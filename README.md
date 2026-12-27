# M.A.T.E. — Minimalist Assistant for Tranquil Education

> *Less noise. More knowledge.*

M.A.T.E. is a calm, distraction-free learning workspace built with **React**, **TypeScript**, **Vite**, and **Tailwind CSS**. It lets students import YouTube lectures and playlists *and* upload PDF or TXT study materials into one quiet environment—complete with note-taking, highlighting, focus timers, progress tracking, and optional AI-powered study tools.

---

## Features

### 1. YouTube Learning Workspace (`/`, `/learn/:playlistId/:videoId`)
- Paste any public YouTube video or playlist URL (`youtube.com`, `youtu.be`, `music.youtube.com`).
- Real embedded playback (`youtube.com/embed/...`) without comments, Shorts, or algorithmic recommendations.
- Works **with or without** an API key:
  - **With `VITE_YOUTUBE_API_KEY`**: Fetches full playlist items (up to 50), exact durations, thumbnails, and descriptions via YouTube Data API v3.
  - **Without a key**: Uses YouTube oEmbed (for single videos) and native `videoseries` embeds (for playlists).
- Collapsible right study panel with **Content**, **Notes** (auto-saved, timestamped, searchable, Markdown export), **AI Tutor**, and **Quiz**.
- Distraction-free **Focus Mode** with an optional floating timer.

### 2. M.A.T.E. Reader (`/documents`, `/reader/:documentId`)
- **Multi-file upload** for **PDF** and **TXT** documents (up to 50 MB each) via drag-and-drop on the Home page or `/documents`.
- Real **local persistence** using **IndexedDB** (`mate_reader_db_v1`) for uploaded file blobs and extracted page text, plus `localStorage` for metadata, notes, bookmarks, and annotations.
- **Document Library (`/documents`)**: Continue Reading highlight, All / Recently Opened / Favourites / Completed tabs, subject folders, search, sort, grid/list toggle, rename, move, download, and delete.
- **Google PDF Viewer-style toolbar**: Page navigation, zoom presets, fit width/page, rotate, selectable text layer, highlight, freehand drawing, eraser, undo/redo, search, fullscreen, print, document properties, and view modes (`single`, `double`, `continuous`).
- **Left Sidebar**: Lazy-loaded **Pages** thumbnails, extracted PDF **Contents** / TXT heading outline, and editable **Bookmarks**.
- **TXT Reader**: Light, Sepia, and Dark reading themes, font family switcher (`sans`, `serif`, `mono`), adjustable font size, line spacing, and width.
- **Right Study Panel**:
  - **Summary** (8 styles, page/range/selection/document scope, hierarchical chunking for long docs, clickable `[Page X]` links).
  - **Notes** (Markdown + KaTeX math `$...$` / `$$...$$`, formatting toolbar, undo/redo, pin, search, fullscreen editor, autosave, and real **PDF / TXT / Markdown** export).
  - **AI Tutor** (document-aware Q&A with page/selection/document context, prompt-injection safety framing, copy & save to notes).
  - **Quiz** (MCQ, True/False, Fill in the blank, Short answer, Numerical; grading, explanations, retry incorrect, weak topics & recommended revision pages).
- **Pomodoro Focus System**: Drift-free timestamp-based timer with four presets (`Quick 15/3`, `Classic 25/5`, `Deep 50/10`, `Extended 90/15`), custom intervals, optional sound chime & browser notifications, and gentle break prompts.
- **Keyboard Shortcuts** (press `?` inside the Reader): `←`/`→` pages, `F` Focus Mode, `N` Notes, `S` Summary, `Q` Quiz, `B` Bookmark, `H` Highlight, `+`/`-` Zoom, `Esc` exit/close.

### 3. Study Hub & Utilities
- **Dashboard (`/dashboard`)**: Continue Learning, Continue Reading, live Focus Session widget, Subjects progress, Weekly Learning chart, Reading Time, Focus Sessions, Quiz Avg, and Quick Import.
- **Library (`/library`) & Playlist Details (`/playlist/:id`)**: Filter, sort, grid/list view, local custom sections, and subject reassignment.
- **Study Planner (`/planner`)**: Weekly calendar, today's plan, upcoming sessions, and guilt-free rescheduling.
- **Focus Room (`/focus`)**: Centered, minimal timer synced with the rest of the app.
- **Notebooks (`/notes`)**: 3-pane searchable notebook linked to lecture timestamps.
- **Progress (`/progress`)**: Weekly/monthly activity, subject completion, and personal milestones.
- **Settings (`/settings`)**: Light / Night / System theme, font size, reduced motion, playback/focus defaults, JSON export, and demo reset.
- **Utility pages**: Help & Support (`/help`), Privacy Policy (`/privacy`), Terms of Service (`/terms`), Offline (`/offline`), Import Error (`/import-error`), and 404.

---

## Tech Stack

- **UI & Routing**: React 18, TypeScript (strict), Vite 6, React Router DOM v6
- **Styling & Icons**: Tailwind CSS 3.4 (CSS custom properties for Light & Night modes), Lucide React
- **Typography**: Manrope (headings), Inter (body), Geist Mono (timers & timestamps)
- **Document & Export Engine**: `pdfjs-dist` (PDF rendering & text extraction), `jspdf` (PDF note export), `katex` (math rendering)
- **Client Storage**: IndexedDB (document blobs & extracted text) + `localStorage` (app state & settings)

---

## Getting Started

### Prerequisites
- Node.js 18+ and npm

### Installation
```bash
git clone <your-repo-url>
cd M.A.T.E
npm install
```

### Run Locally
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173).

### Production Build
```bash
npm run build
npm run preview
```

---

## Environment Variables

Copy `.env.example` to `.env` to configure optional integrations. Never commit `.env` (it is already listed in `.gitignore`).

```env
# Optional: YouTube Data API v3 key for fetching full playlist items, titles, thumbnails, and durations.
VITE_YOUTUBE_API_KEY=

# Optional: AI provider for M.A.T.E. Reader (Summary, AI Tutor, Quiz).
# Recommended for production: point to your own backend proxy so keys stay server-side.
VITE_AI_API_ENDPOINT=

# For local development only (from https://aistudio.google.com/apikey)
VITE_GEMINI_API_KEY=
VITE_GEMINI_MODEL=gemini-2.0-flash
```

> **Note:** Reading PDFs/TXTs, highlighting, drawing, bookmarks, manual note-taking, Pomodoro timers, Focus Mode, and PDF/TXT/MD exports all work **without any API keys**.

---

## Project Structure

```text
M.A.T.E/
├── public/images/                 # Pastel study illustrations
├── src/
│   ├── components/
│   │   ├── reader/
│   │   │   ├── PdfPageCanvas.tsx  # Lazy-loaded PDF canvas, text layer & SVG annotations
│   │   │   ├── PomodoroWidget.tsx # Toolbar Pomodoro timer & preset tiers
│   │   │   └── ReaderRightPanel.tsx # Summary, Notes, AI Tutor & Quiz panel
│   │   ├── AppShell.tsx           # Collapsible sidebar, top bar & mobile bottom nav
│   │   ├── DocumentDropzone.tsx   # Drag-and-drop PDF/TXT uploader
│   │   ├── ImportModal.tsx        # Quick YouTube URL importer modal
│   │   ├── MathText.tsx           # Safe Markdown + KaTeX + [Page X] renderer
│   │   └── ...                    # BrandLogo, ThemeToggle, SubjectIcon, ToastContainer
│   ├── context/
│   │   ├── AppContext.tsx         # Global workspace state & YouTube library
│   │   └── ReaderContext.tsx      # Documents, notes, annotations, AI & Pomodoro state
│   ├── data/sampleData.ts         # Seeded demo courses, subjects, notes & tasks
│   ├── pages/                     # All 14 routed page components
│   ├── services/
│   │   ├── aiService.ts           # Chunked summarization, Tutor & Quiz generation
│   │   ├── documentDb.ts          # IndexedDB storage helpers
│   │   ├── exportService.ts       # PDF, TXT & Markdown exporters
│   │   ├── pdfProcessor.ts        # PDF.js parsing, thumbnails & TXT outlining
│   │   └── youtubeApi.ts          # YouTube URL parser, Data API v3 & oEmbed fallback
│   ├── types/                     # TypeScript interfaces (index.ts, reader.ts)
│   ├── App.tsx                    # Route definitions & providers
│   ├── index.css                  # Light/Night theme tokens & accessibility rules
│   └── main.tsx                   # React entrypoint
├── .env.example
└── package.json
```

---

## Current Limitations & Production Notes

- **Local-only storage**: This app currently runs as a client-side SPA. Uploaded documents and user records are stored per browser in IndexedDB and `localStorage` rather than a remote database or private object storage bucket.
- **API keys in Vite**: Any `VITE_*` variable is bundled into client-side code. For public deployments:
  - Restrict `VITE_YOUTUBE_API_KEY` to your domain's HTTP referrers in Google Cloud Console (or proxy requests through a backend).
  - Use `VITE_AI_API_ENDPOINT` backed by a server/serverless function instead of placing `VITE_GEMINI_API_KEY` in production builds.
- **YouTube workspace vs. Reader AI**: The Reader workspace uses live AI calls when configured; the YouTube workspace AI Tutor and quiz bank remain simulated demo features.
- **Scanned PDFs**: Scanned/image-only PDFs are detected automatically and flagged with a notice; OCR is not currently bundled.

---

## License

This project is licensed under the [MIT License](LICENSE).
