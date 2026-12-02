# 2D-in-3D World — Cartoon 3D Shorts Engine

Portable workspace containing the shared 3D architectural/prop kit (`src/shared/kit/`), multi-video Remotion + React Three Fiber projects (`src/videos/`), multi-agent choreography/QA workflow (`teamwork/`), reference sheets (`references/`), audio/voice assets (`audio/`, `voice/`), packaging/QA utilities (`scripts/`), and a backup of the global Antigravity skill & production rules (`plugins/claude-animated-shorts/`).

## Setup on a New Machine

1. **Install system tools:** Node.js (v18+), Python 3 (with `Pillow`), and `ffmpeg` / `ffprobe` on `PATH`.
   - Ensure the **Arial Black** font is installed (Windows: `C:/Windows/Fonts/ariblk.ttf`; update `FONT_PATH` in packaging scripts on macOS/Linux).
2. **Install Node dependencies:**
   ```bash
   npm install
   ```
3. **Verify TypeScript:**
   ```bash
   npm run typecheck
   ```
4. **Restore Antigravity skill & rules (optional):**
   Copy `plugins/claude-animated-shorts/` into `~/.gemini/config/plugins/claude-animated-shorts/` (and symlink or copy `references/` into its `skills/cartoon-3d-short/references/` if needed).

## Useful Commands

- **Preview studio:** `npm run studio`
- **Verify captions / package a short:** e.g. `python scripts/clever_package.py --captions-only`
- **Pre-render preview stills:** `node scripts/bridge-stills.mjs ...`
- **QA & reference benchmark:** `python scripts/short_qa.py <video.mp4> <qa_dir>` and `python teamwork/scripts/learn_compare.py --video <video.mp4> --project <proj> --profile <day|sunset|dark> --qa-dir <qa_dir>`
