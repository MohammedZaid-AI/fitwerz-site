# FITWERZ site

## Run it
    npm start
Open http://127.0.0.1:3000/. Needs Node 20.12 or newer. There is nothing to install.

## AI fit finder (Groq)
1. Create a key at https://console.groq.com/keys
2. Copy `.env.example` to `.env.local` and put the key after `GROQ_API_KEY=`
3. Restart. The startup line should say "Groq key found".

`.env.local` is ignored by git and Vercel. Never put the key in `js/` or `index.html`.
Without a key, or if Groq fails, the page uses the quick form instead.

- Model: the `MODEL` line at the top of `api/fit.js`.
- Tagline, products, prices and size chart: `js/data.js`. `index.html` holds fallback copies of the tagline for search engines.
- Logo: `assets/img/logo.png` (light backgrounds) and `logo-white.png` (dark), made from the client's `Logo.png`; `favicon.png` and `share.png` are cut from the same art. Never redraw it in code. Sizes: the variables at the top of `css/styles.css`.

## 360 view in Try Fit
The 360° button blends the product's angle photos. To use a real 360 set instead, add the folder `assets/img/model360/<product id>/` (ids are in `js/data.js`); nothing else needs editing.
- Files: `frame-01.webp`, `frame-02.webp` ... `frame-100.webp`, with no gaps (it stops at the first missing number).
- 12 frames at least, 36 recommended, up to 360. Spread evenly over one full turn: frame 01 is the front, then turning towards Right, Back, Left.
- Size: 553 × 940 px, like the photos in `assets/img/model/`, all the same, ideally under 60 KB each.
- Without the folder, the browser console shows one "404" for `frame-01.webp` the first time a visitor turns that product. That is expected.

## Vercel
Add `GROQ_API_KEY` under Project Settings > Environment Variables, then deploy. The server function is `api/fit.js`.

## Limits
- This site: 20 chat messages per 10 minutes per IP, counted separately by each server instance.
- Groq: your account's own limits apply to all shoppers together. Check them at https://console.groq.com/settings/limits
