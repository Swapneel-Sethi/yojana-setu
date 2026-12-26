import json
import subprocess
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "docs" / "recording"
OUT.mkdir(parents=True, exist_ok=True)

LINES = [
    "Good evening, sir. Across India, millions of citizens qualify for government welfare schemes yet never receive them. Eligibility rules are scattered, documents confusing, portals fragmented. Existing tools list schemes. They do not act.",
    "Step one. Select a citizen profile. Here is Ramesh, a small farmer in Bihar. Yojana Setu plans its own approach, then calls tools live across eighteen central and Bihar schemes: searching the catalogue, evaluating each rule deterministically, and verifying official sources.",
    "Step two. Review the audited action plan. Every rule returns pass, fail, or unknown, with a rule ID, verified date, and official source link. Open questions are listed so nothing is guessed. Tick documents, then download the application pack with its complete audit record.",
    "Step three. Confirm the missing details. We mark PM-KISAN enrolment, e-KYC, crop, district, and season as confirmed, then re-run. Unknown checks convert into firm passes, and the decision changes immediately.",
    "Step four. Switch to Sunita, a street vendor in Uttar Pradesh. The agent plans afresh for her profile. Notice Vas Sthal Kray Sahayata is decisively rejected for a land-owning household, because the landless condition fails.",
    "Same input, same rule version, same result. The model plans and explains; deterministic code decides. Every source cited, no rule invented. Yojana Setu is ready for your submission, sir.",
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
