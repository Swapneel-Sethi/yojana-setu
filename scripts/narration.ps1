Add-Type -AssemblyName System.Speech

$outDir = Join-Path $PSScriptRoot '..\docs\recording'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$lines = @(
  'Across India, millions of citizens qualify for government welfare schemes but never receive them. Eligibility rules are scattered, documents are confusing, and portals are hard to navigate. Existing tools list schemes. They do not act.',
  'Meet Yojana Setu, an autonomous AI agent. Watch it plan its own steps and call tools live: searching a curated scheme catalogue, evaluating published rules deterministically, estimating benefits, and checking official sources.',
  'For Ramesh, a farmer in Bihar, the agent finds PM KISAN, PMAY Gramin, and Kisan Credit Card. Each result shows exact rule checks, a document checklist, and a downloadable application pack with official portal links.',
  'Now switch to Sunita, a street vendor in Uttar Pradesh. The agent re-plans from scratch and surfaces PM SVANidhi, Ujjwala, Sukanya Samriddhi, and Stand-Up India. Every recommendation comes from her profile and cited rules.',
  'Yojana Setu is grounded, transparent, and practical. Every tool call is visible, every source is cited, and no eligibility rule is invented. Built for AI Agent Hackathon 2026.'
)

$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.SelectVoice('Microsoft Zira Desktop')
$synth.Rate = 1

$segments = @()
for ($i = 0; $i -lt $lines.Count; $i++) {
  $wav = Join-Path $outDir ("voice-$i.wav")
  $synth.SetOutputToWaveFile($wav)
  $synth.Speak($lines[$i])
  $synth.SetOutputToNull()
  $segments += $wav
}
$synth.Dispose()

$scenes = @()
for ($i = 0; $i -lt $segments.Count; $i++) {
  $dur = ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 $segments[$i]
  $seconds = [math]::Ceiling([double]::Parse($dur, [System.Globalization.CultureInfo]::InvariantCulture)) + 2
  $scenes += $seconds
}

$concatList = Join-Path $outDir 'concat.txt'
$linesOut = @()
for ($i = 0; $i -lt $segments.Count; $i++) {
  $path = ($segments[$i] -replace '\\', '/')
  $linesOut += "file '$path'"
  if ($i -lt $segments.Count - 1) {
    $gap = Join-Path $outDir "gap-$i.wav"
    ffmpeg -y -f lavfi -i "anullsrc=r=22050:cl=mono" -t 1.2 $gap -loglevel error
    $gapPath = ($gap -replace '\\', '/')
    $linesOut += "file '$gapPath'"
  }
}
Set-Content -Path $concatList -Value $linesOut -Encoding ascii
$narration = Join-Path $outDir 'narration.wav'
ffmpeg -y -f concat -safe 0 -i $concatList -ac 1 -ar 22050 $narration -loglevel error

$total = ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 $narration
Write-Output ("SCENES=" + ($scenes -join ','))
Write-Output ("NARRATION_SECONDS=" + $total)
