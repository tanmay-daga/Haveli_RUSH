# Haveli Rush: Bhool Bhulaiyaa Run

A 3D-perspective, Bhool Bhulaiyaa-inspired Subway Surfers-style endless runner featuring customizable friend portraits, custom MP3 soundtrack & meme sound effects, Bollywood meme pop-ups, and a high-score leaderboard.

## Two Editions Included

- **`vanilla/` (Pure 3-File Edition — Zero Firebase, Zero Build Step)**
  - `vanilla/index.html`
  - `vanilla/style.css`
  - `vanilla/file.js`
  Built 100% with plain HTML, CSS, and JavaScript. Saves names, portraits, leaderboard, and lock state in `localStorage` and uploaded audio in `IndexedDB`.

- **Root (`src/`, `index.html`, `package.json`, `vercel.json`) — Live AI Studio Edition**
  Full React + TypeScript + Vite edition with Firebase cloud sync so the owner can save character names, photos, and songs across all players.

## Deploying ONLY the 3 Pure HTML/CSS/JS Files to GitHub & Vercel

1. Create a new empty repository on GitHub (e.g. `haveli-rush`).
2. Upload **only** the 3 files from the `vanilla/` folder into that repository:
   - `index.html`
   - `style.css`
   - `file.js`
3. Go to [vercel.com/new](https://vercel.com/new), import that repository, keep **Framework Preset: Other** (no build command needed), and click **Deploy**.

### Optional: Deploying From This Full Repo on Vercel
- For the **React + Vite edition**: leave **Root Directory** empty (`vercel.json` handles the build automatically).
- For the **pure 3-file HTML/CSS/JS edition**: set **Root Directory** to `vanilla` and **Framework Preset** to **Other**.

## Optional Static Assets for Everyone
To ship permanent default photos, music, or meme images inside your pure HTML/CSS/JS site without any backend, simply place them in the same folder as `index.html`:
- Friend portraits: `char1.png` – `char5.png`
- Background track: `theme.mp3`
- Meme sound effects: `meme1.mp3` – `meme6.mp3`
- Meme pop-up images: `meme1.jpg` – `meme6.jpg`, `meme_gameover1.jpg` – `meme_gameover3.jpg`
