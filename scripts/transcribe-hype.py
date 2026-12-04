#!/usr/bin/env python3
"""Turns every voice file in public/audio/hype/ into text, so the text always
matches what the voice really says.

Setup (once):
    python3 -m venv ~/hype-venv
    ~/hype-venv/bin/pip install faster-whisper
Run:
    ~/hype-venv/bin/python scripts/transcribe-hype.py            # model small.en
    ~/hype-venv/bin/python scripts/transcribe-hype.py base.en    # smaller / faster
Result: public/hype-transcripts.json  ([{text, clip}, ...])
"""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np

from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent.parent
FOLDER = ROOT / "public" / "audio" / "hype"
OUT = ROOT / "public" / "hype-transcripts.json"
MODEL = sys.argv[1] if len(sys.argv) > 1 else "small.en"

files = sorted(FOLDER.glob("*.mp3"), key=lambda p: int(re.findall(r"\d+", p.name)[0]))
if not files:
    sys.exit(f"No mp3 files in {FOLDER}")

def load_audio(path):
    """Mono 16 kHz float samples. Does not depend on faster-whisper's own decoder."""
    if shutil.which("ffmpeg"):
        raw = subprocess.run(
            ["ffmpeg", "-nostdin", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
            capture_output=True, check=True,
        ).stdout
        return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    import av

    chunks = []
    with av.open(str(path)) as container:
        resampler = av.AudioResampler(format="s16", layout="mono", rate=16000)
        for frame in container.decode(container.streams.audio[0]):
            for out in resampler.resample(frame):
                chunks.append(out.to_ndarray().reshape(-1))
        for out in resampler.resample(None):
            chunks.append(out.to_ndarray().reshape(-1))
    if not chunks:
        return np.zeros(0, dtype=np.float32)
    return np.concatenate(chunks).astype(np.float32) / 32768.0


print(f"Loading model {MODEL} (first time it downloads it)...")
model = WhisperModel(MODEL, device="cpu", compute_type="int8")

result = []
for i, f in enumerate(files, 1):
    segments, _info = model.transcribe(
        load_audio(f),
        language="en",
        beam_size=5,
        initial_prompt="Huss Huss. Short gym motivation lines.",
        vad_filter=False,
    )
    text = " ".join(s.text.strip() for s in segments).strip()
    result.append({"text": text, "clip": f"/audio/hype/{f.name}"})
    print(f"{i:2d}/{len(files)} {f.name}: {text or '(nothing heard)'}")

OUT.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
empty = sum(1 for r in result if not r["text"])
print(f"\nSaved {OUT}  ({len(result)} files, {empty} with nothing heard)")
