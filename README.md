# Haveli Rush: Bhool Bhulaiyaa Run

A 3D-perspective, Bhool Bhulaiyaa-inspired Subway Surfers-style endless runner featuring customizable friend portraits, custom MP3 soundtrack and meme sound effects, Bollywood meme pop-ups, a high-score leaderboard, and permanent cloud sync via Firebase.

## Project Structure

- **Root (`src/`, `index.html`, `package.json`, `vercel.json`)** — Full React + TypeScript + Vite web app with Firebase Firestore & Auth.
- **`vanilla/`** — Standalone zero-build edition containing **only 3 files**:
  - `vanilla/index.html`
  - `vanilla/style.css`
  - `vanilla/file.js`

Both editions connect to the same Firebase backend so character names, face photos, background music (up to 7.5 MB MP3), and meme sound effects stay synced for every player.

## Features

- 3-lane endless runner with click/tap, swipe, trackpad scroll, and keyboard controls (Arrow Keys / WASD / Space / Esc).
- Haunted double doors, floating ghosts, jumpable barricades, glowing laddoos, and Diya Shield power-up.
- Oval friend face portraits with aspect-preserving cover cropping, gold collar framing, and animated run/jump/tilt reactions.
- Built-in Raag Bhairavi + tabla Web Audio synth beat and energetic meme sound effect defaults.
- **Lock / Unlock Edit Mode**: public visitors see a clean locked lineup with no login required; clicking the top-right lock icon lets the owner Google account edit names, upload photos, and replace songs or meme SFX permanently.
- Local `localStorage` high-score leaderboard and IndexedDB audio version caching.

## Local Development

### React + Vite Edition
```bash
npm install
npm run dev
```

### 3-File HTML / CSS / JS Edition (`vanilla/`)
Serve the `vanilla/` folder with any static server (e.g. VS Code Live Server or `npx serve vanilla`).

## Deploying to Vercel

### Option A: Deploy the Full React + Vite App
1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Vercel automatically uses `vercel.json` (`npm run build` → `dist/`). No environment variables are required.

### Option B: Deploy Only the 3-File Edition (`vanilla/`)
1. Import this repository in Vercel (or push just `index.html`, `style.css`, and `file.js` to a separate repo).
2. Set **Root Directory** to `vanilla` and **Framework Preset** to **Other** (no build command).
3. Click **Deploy**.

### Important for Owner Sign-In on Custom Domains
After deploying to Vercel, add your live domain (for example, `your-app.vercel.app`) under **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works when unlocking Edit Mode.

## Optional Static Assets (`public/`)

You can optionally add static defaults in `public/` (React app) or beside `vanilla/index.html`:
- Friend portraits: `char1.png` – `char5.png`
- Background track: `theme.mp3`
- Meme pop-up images: `meme1.jpg` – `meme6.jpg`, `meme_gameover1.jpg` – `meme_gameover3.jpg`
- Meme sound clips: `meme1.mp3` – `meme6.mp3`
