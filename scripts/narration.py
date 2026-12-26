import json
import math
import subprocess
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "docs" / "recording"
OUT.mkdir(parents=True, exist_ok=True)

LINES = [
    "Good evening, sir. Across India, millions of citizens qualify for government welfare schemes yet never receive them. Eligibility rules are scattered, documents confusing, portals fragmented. Existing tools list schemes. They do not act.",
    "Step one. Select a citizen profile. Here is Ramesh, a small farmer in Bihar. Upon selection, Yojana Setu plans its own approach, then calls tools live: searching the scheme catalogue, evaluating published rules deterministically, and verifying official sources.",
    "Step two. Review the action plan. For Ramesh, the agent ranks PM KISAN, PMAY Gramin, and Kisan Credit Card. Expand any rule check to see why. Tick off documents as you gather them, and download a complete application pack.",
    "Step three. Adapt the profile like a real user. Change a detail, then run the agent again. The rules recompute instantly. Or choose another citizen, such as Sunita, a street vendor in Uttar Pradesh, to see an entirely new plan: PM SVANidhi, Ujjwala, and Stand-Up India.",
    "Every tool call is visible, every source cited, and no eligibility rule is invented. Yojana Setu is ready for your submission, sir.",
]

VOICE = "en-GB-OliverNeural"
RATE = "-7%"
PITCH = "-3Hz"
EQ = "highpass=f=120,lowpass=f=7500,equalizer=f=280:t=q:w=1:g=-2,equalizer=f=3000:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=2:attack=10:release=120"


def run(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)


def duration(path):
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
        text=True,
    ).strip()
    return float(out)


segments = []
for idx, text in enumerate(LINES):
    raw = OUT / f"voice-{idx}-raw.mp3"
    clean = OUT / f"voice-{idx}.wav"
    run([sys.executable, "-m", "edge_tts", "--voice", VOICE, f"--rate={RATE}",
         f"--pitch={PITCH}", "--text", text, "--write-media", str(raw)])
    run(["ffmpeg", "-y", "-i", str(raw), "-af", EQ, "-ac", "1", "-ar", "22050",
         str(clean), "-loglevel", "error"])
    segments.append(clean)

concat = OUT / "concat.txt"
entries = []
for idx, seg in enumerate(segments):
    entries.append(f"file '{seg.as_posix()}'")
    if idx < len(segments) - 1:
        gap = OUT / f"gap-{idx}.wav"
        run(["ffmpeg", "-y", "-f", "lavfi", "-i", "anullsrc=r=22050:cl=mono",
             "-t", "1.4", str(gap), "-loglevel", "error"])
        entries.append(f"file '{gap.as_posix()}'")
concat.write_text("\n".join(entries) + "\n", encoding="ascii")

narration = OUT / "narration.wav"
run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(concat),
     "-ac", "1", "-ar", "22050", str(narration), "-loglevel", "error"])

# Scene starts align with each narration segment start; add 1s tail.
starts = [0.0]
cursor = 0.0
for d in (duration(s) for s in segments):
    cursor += d + 1.4
    starts.append(cursor)
scenes = [math.ceil(starts[i + 1] - starts[i]) + 1 for i in range(len(segments))]

print("SCENES=" + ",".join(str(s) for s in scenes))
print(f"NARRATION_SECONDS={duration(narration):.2f}")
