# FITWERZ site

## Run it
    npm start
Open http://127.0.0.1:3000/. Needs Node 20.12 or newer. There is nothing to install.

## The design
The page is the client's `FITWERZ_Updated_Logo_Index.html`, converted mechanically: `index.html` is its markup, `css/site.css` its style blocks in the original order, `js/site.js` its script, and `assets/client/` its embedded files. Keep the client's file and the original video outside git.

- Products, prices, size ranges and all copy: `js/site.js` and `index.html`.
- WhatsApp number, Instagram and YouTube links: `fwSocialConfig` at the top of `js/site.js` (all empty for now).

## 360 view in Try Fit
No product has frames yet, so Try Fit shows the client's four angles. A product gets the drag-to-spin view once it has a full set of frames.

    node scripts/make-360.mjs <video> <product> <colour>
    node scripts/make-360.mjs "C:/videos/trunk.mp4" FW-01 "Jet Black"

The video must be exactly one full turn, starting at the front, with no extra start or end footage. The script needs ffmpeg, writes 36 frames to `assets/client/360/<product id>/<colour>/` (here `1/jet-black/`) and updates `assets/client/360/manifest.json`. Add `--reverse` if dragging turns the model the wrong way. Then commit the frames and the manifest.

Frames added by hand must be named `frame-001.webp`, `frame-002.webp` and so on, at least 24 of them; run `node scripts/make-360.mjs --scan` afterwards. The page only loads folders listed in the manifest.

The code is in `js/spin360.js` and `css/spin360.css`. The converter (`_client_ref/build.py`, kept outside git) puts their two tags back into `index.html`; if a new client file is converted any other way, add them by hand. The viewer relies on the client's Try Fit element ids.

## All angles
Try Fit has an "All angles" button that shows the client's model photos side by side (`js/angles.js`, `css/angles.css`). It finds the photos by their `-front/-right/-back/-left.webp` names. Products with 360 frames show only the 360.

## AI fit finder (Groq), not connected to the page
`api/fit.js` still works, but nothing on the page calls it: the client's help popup has no text box and says it is "not a live agent".
The function reads its own catalogue from `js/data.js`, which still has the earlier product and fabric names. Update that before connecting it again.

To run it: create a key at https://console.groq.com/keys, copy `.env.example` to `.env.local` and put the key after `GROQ_API_KEY=`. Never put the key in `js/` or `index.html`. Model: the `MODEL` line in `api/fit.js`. Limit: 20 messages per 10 minutes per IP, per server instance.

## Vercel
Add `GROQ_API_KEY` under Project Settings > Environment Variables, then deploy. The server function is `api/fit.js`.

