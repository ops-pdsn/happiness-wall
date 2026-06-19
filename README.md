# Happiness Wall — live photo wall for your DOOH screen

People scan a QR on the screen → pick a frame → take a selfie → you approve it → it appears on the big screen. The wall always shows the **latest 10** photos (the oldest drops off when an 11th is approved).

## The 3 pages
| Page | URL | Who uses it |
|------|-----|-------------|
| **Phone upload** | `/` | The audience (opens when they scan the QR) |
| **The wall** | `/screen` | The big screen — put **this URL** into your Lemma slot |
| **Approve photos** | `/admin` | You / your operator, on a phone or laptop |

## Run it on your computer (to test)
You need **Node.js** installed (nodejs.org).
1. Open a terminal in this folder.
2. `npm install`
3. `npm start`
4. Open `http://localhost:3000/screen` (the wall) and `http://localhost:3000/admin` (approvals) in your browser.
5. To test the phone page from your actual phone on the same Wi‑Fi, find your computer's IP (e.g. `192.168.1.5`) and open `http://192.168.1.5:3000/` on the phone. Upload a photo → approve it in `/admin` → watch it pop onto `/screen`.

## Going live (important)
For the real event the server must be on the **public internet with HTTPS** (`https://...`), because:
- the audience's phones are on mobile data, not your screen's network, and
- phone cameras / sharing only work on secure (HTTPS) pages.

Easiest path for a beginner: deploy this folder to a free host like **Render.com** or **Railway.app** (both give you an `https://` link automatically and run `npm start` for you). Upload the folder, set the start command to `npm start`, deploy — you'll get a URL like `https://happiness-wall.onrender.com`.

Then:
- **Wall URL** = `https://your-app.onrender.com/screen` → paste into your **Lemma web/URL slot** (10 sec, repeating in your loop).
- The QR on the screen updates itself automatically to point at the phone page — nothing to configure.
- Open `/admin` on your phone during the event to approve photos.

## Customise (optional)
- **Hashtag & event name:** edit the two lines marked `EDIT THESE` at the top of the `<script>` in **both** `public/screen.html` and `public/index.html`.
- **Background image on the screen:** in `public/screen.html`, find `--bg:` near the top and follow the comment there to use your own image.
- **How many photos stay on the wall:** change `MAX_PHOTOS` at the top of `server.js`.
- **Frames:** there are 4 (Polaroid, Gold, Neon, Hearts) drawn in `public/index.html` (the `frames` object). You can tweak colours/text there.

## Good to know
- Approved photos are saved in the `uploads/` folder; the list is kept in `data.json`, so a restart during the event won't wipe the wall.
- Because **you approve every photo**, nothing reaches the public screen without your OK.
- This is a working starter. For a big public event, also consider: a stronger admin password/login, basic rate-limiting on uploads, and a backup screen URL.
