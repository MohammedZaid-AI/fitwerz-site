# FITWERZ site

## Run it
    npm start
Open http://127.0.0.1:3000/. Needs Node 20.12 or newer. There is nothing to install.

## The design
The page is the client's `FITWERZ_Updated_Logo_Index.html`, converted mechanically: `index.html` is its markup, `css/site.css` its style blocks in the original order, `js/site.js` its script, and `assets/client/` its embedded files. Keep the client's file and the original video outside git.

- Products, prices, size ranges and all copy: `js/site.js` and `index.html`.
- WhatsApp number, Instagram and YouTube links: `fwSocialConfig` at the top of `js/site.js` (all empty for now).

## AI fit finder (Groq), not connected to the page
`api/fit.js` still works, but nothing on the page calls it: the client's help popup has no text box and says it is "not a live agent".
The function reads its own catalogue from `js/data.js`, which still has the earlier product and fabric names. Update that before connecting it again.

To run it: create a key at https://console.groq.com/keys, copy `.env.example` to `.env.local` and put the key after `GROQ_API_KEY=`. Never put the key in `js/` or `index.html`. Model: the `MODEL` line in `api/fit.js`. Limit: 20 messages per 10 minutes per IP, per server instance.

## Vercel
Add `GROQ_API_KEY` under Project Settings > Environment Variables, then deploy. The server function is `api/fit.js`.

