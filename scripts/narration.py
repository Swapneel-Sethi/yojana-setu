import json
import subprocess
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "docs" / "recording"
OUT.mkdir(parents=True, exist_ok=True)

LINES = [
    "Good evening, sir. Across India, millions of citizens qualify for government welfare schemes yet never receive them. Eligibility rules are scattered, documents confusing, portals fragmented. Existing tools list schemes. They do not act.",
    "Step one. Select a citizen profile. Here is Ramesh, a small farmer in Bihar. Upon selection, Yojana Setu plans its own approach, then calls tools live: searching the scheme catalogue, evaluating published rules deterministically, and verifying official sources.",
    "Step two. Review the action plan. For Ramesh, the agent ranks PM KISAN, PMAY Gramin, and Kisan Credit Card. Expand any rule check to see why. Tick off documents as you gather them, and download a complete application pack.",
    "Step three. Adapt the profile like a real user. Change annual income to ninety thousand rupees, then run the agent again. Every rule check recomputes from the updated facts, with no stale recommendations.",
    "Step four. Or choose another citizen. Sunita is a street vendor in Uttar Pradesh. The agent plans afresh and surfaces PM SVANidhi, Ujjwala, Sukanya Samriddhi, and Stand-Up India, each tied to her profile.",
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

scene_times = json.loads((OUT / "scene-times.json").read_text())
video_dur = duration(OUT / "demo-raw.webm")
inputs = []
filters = []
for idx, (seg, ms) in enumerate(zip(segments, scene_times)):
    inputs += ["-i", str(seg)]
    filters.append(f"[{idx}:a]adelay={int(ms)}:all=1,apad[a{idx}]")
mix = "".join(f"[a{i}]" for i in range(len(segments)))
filters.append(
    f"{mix}amix=inputs={len(segments)}:duration=longest:dropout_transition=0,"
    f"apad,atrim=0:{video_dur:.3f}[out]"
)

narration = OUT / "narration.wav"
run(["ffmpeg", "-y", *inputs, "-filter_complex", ";".join(filters),
     "-map", "[out]", "-ac", "1", "-ar", "22050", str(narration), "-loglevel", "error"])
print(f"SCENES={','.join(str(t) for t in scene_times)}")
print(f"VIDEO_SECONDS={video_dur:.2f}")
