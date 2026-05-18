# Whisperize

Audio & video to subtitles — a native macOS app built with Tauri v2.

<img width="1294" height="837" alt="image" src="https://github.com/user-attachments/assets/7e6ac9e4-a895-4841-be2c-635fcb98826c" />

Drop a file or paste a YouTube / Google Meet / Facebook link. Whisperize
extracts audio with **ffmpeg**, downloads remote sources with **yt-dlp**,
and transcribes on-device with **whisper.cpp** (Apple Silicon Metal
accelerated). Output is `.srt` + `.txt` (and optionally `.vtt`) in
`~/Movies/Subs/`.

Everything runs locally; nothing leaves your Mac.

## Requirements

- macOS 12+ (Apple Silicon recommended)
- [Homebrew](https://brew.sh)
- The Setup wizard will install the rest on first run:

  ```
  brew install ffmpeg yt-dlp whisper-cpp
  ```

## Models

Whisper models are downloaded into
`~/Library/Application Support/Whisperize/models/`.

| ID                 | Size     | Best for                          |
| ------------------ | -------- | --------------------------------- |
| `tiny`             | 75 MB    | drafts, low-power machines        |
| `base`             | 142 MB   | everyday meetings                 |
| `small`            | 466 MB   | mixed-language conversations      |
| `medium`           | 1.5 GB   | noisy audio, heavy accents        |
| `breeze-asr-q5k`*  | ~1 GB    | best-in-class Chinese (MediaTek)  |

\* Breeze ASR has no public download URL — drop the `.bin` into the models
folder manually, or use Models → "Import local file…" (planned).

## Development

```bash
pnpm install
pnpm tauri dev      # GUI app with HMR
pnpm tauri build    # .dmg + .app in src-tauri/target/release/bundle/
```

### Architecture

```
src/                React + TypeScript UI (ported from Anthropic Design
                    handoff — see /tmp/design/stt/)
  state/            zustand store + shared types
  lib/              icons, providers, atoms, IPC bridge
  components/       reusable UI (DropZone, JobCard, ModelTable…)
  views/            top-level pages (Inbox / History / Models / etc.)
src-tauri/          Rust backend
  commands/         #[tauri::command] entry points
  pipeline/         download → extract → transcribe → export
  process_runner    tokio Command + line stream + cancellation
  brew              brew install with streaming stdout
  model_download    reqwest stream + sha256 verify
  db                SQLite history via rusqlite
```

Pipeline → frontend event names:

```
job:created   job:step      job:progress  job:log
job:done      job:failed    job:cancelled
install:stdout  install:done  install:failed
model:download:progress  model:download:done
deps:changed
```

### Reference (origin)

This project's pipeline mirrors the shell scripts in
`/Users/ray/ai-personal/google-meets-transcripts/`
(`01_download.sh` / `02_to_mp3.sh` / `03_transcribe.sh`), and the UI is
ported pixel-perfectly from the Claude Design handoff bundle.

## Privacy

No audio or transcripts leave your machine. The only network traffic
Whisperize makes itself is:

- model downloads (HuggingFace `ggerganov/whisper.cpp`)
- whatever `yt-dlp` does when you paste a link

## License

MIT.
