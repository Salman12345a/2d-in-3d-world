# Long-Form Input Drop Folder (`longform_inputs/`)

Place raw long-form YouTube assets here before running `longform/scripts/split_audio_minutes.py`:

```text
longform_inputs/
├── voiceover/<proj>.mp3     (or .wav / .m4a — full 5–20 min narration, kept 100% unaltered)
└── transcript/<proj>.txt    (exact script text to fix any Whisper transcription spelling)
```

Do **not** mix long-form files into `next_video_inputs/` (keep `next_video_inputs/` clean for Shorts).
