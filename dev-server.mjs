/* Local server: the static site plus /api/fit, over HTTP/1.1. Not used on Vercel.
   Reads GROQ_API_KEY from .env.local if that file exists. */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import fit from './api/fit.js';

try { process.loadEnvFile(fileURLToPath(new URL('.env.local', import.meta.url))); } catch {}

const root = fileURLToPath(new URL('.', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.json': 'application/json' };
const port = Number(process.env.PORT) || 3000;

createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/api/fit') return await fit(req, res);
    const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
    // only the public site: no dotfiles, server code or dependencies
    const inner = file.slice(root.length).split(sep);
    if (!file.startsWith(root) || !(inner.join('/') === 'index.html' || ['css', 'js', 'assets'].includes(inner[0])) || inner.some(part => part.startsWith('.'))) throw new Error('blocked');
    const body = await readFile(file);
    const headers = { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Accept-Ranges': 'bytes' };
    // videos are fetched in ranges (Safari insists)
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    const from = range ? Number(range[1]) : 0;
    const to = range && range[2] ? Math.min(Number(range[2]), body.length - 1) : body.length - 1;
    if (range && from <= to) {
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${from}-${to}/${body.length}`, 'Content-Length': to - from + 1 });
      return res.end(body.subarray(from, to + 1));
    }
    res.writeHead(200, { ...headers, 'Content-Length': body.length });
    res.end(body);
  } catch {
    if (!res.headersSent) res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/  (AI fit finder: ${process.env.GROQ_API_KEY ? 'Groq key found' : 'no Groq key, quick finder only'})`));
