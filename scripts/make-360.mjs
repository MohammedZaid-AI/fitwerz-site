// Turns a turntable video (exactly one full circle) into 360 frames for Try Fit.
//   node scripts/make-360.mjs <video> <product> <colour> [--reverse]
//   node scripts/make-360.mjs --scan        rebuild the list after adding or removing frames by hand
// <product> is the id or code (1 or FW-01). <colour> is the name ("Jet Black").
// Needs ffmpeg and ffprobe.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, copyFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FRAMES = 36, MAX_WIDTH = 900;
const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'client', '360');
const frameName = n => `frame-${String(n).padStart(3, '0')}.webp`;
const folders = dir => existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name) : [];

// manifest.json tells the page which folders have frames, so it never requests files that are not there
function scan() {
  const list = {};
  for (const id of folders(root)) for (const colour of folders(join(root, id))) {
    const files = new Set(readdirSync(join(root, id, colour)));
    let count = 0;
    while (files.has(frameName(count + 1))) count++;
    if (count) list[`${id}/${colour}`] = count;
  }
  mkdirSync(root, { recursive: true });
  writeFileSync(join(root, 'manifest.json'), JSON.stringify(list, null, 2) + '\n');
  console.log('manifest.json:', list);
}

function make(video, product, colour, reverse) {
  const id = String(Number(product.replace(/^fw-?/i, '')));
  const slug = colour.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (id === 'NaN' || id === '0' || !slug) throw new Error('Give the product as 1 or FW-01, and the colour as a name.');

  // picked by time, not frame number: phone videos often have an uneven frame rate
  const times = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=best_effort_timestamp_time',
    '-of', 'default=nw=1:nk=1', video], { encoding: 'utf8', maxBuffer: 1 << 26 }).split(/\r?\n/).map(parseFloat).filter(Number.isFinite);
  const total = times.length;
  if (total < FRAMES) throw new Error(`The video has ${total} frames. It needs at least ${FRAMES}.`);

  // evenly spaced over the circle; the end of the video is the same angle as the start, so it is not used
  const first = times[0], span = times[total - 1] - first, turn = span + span / (total - 1);
  let at = 0;
  const picks = Array.from({ length: FRAMES }, (_, i) => {
    const wanted = first + i * turn / FRAMES;
    while (at + 1 < total && Math.abs(times[at + 1] - wanted) <= Math.abs(times[at] - wanted)) at++;
    return at;
  });
  const temp = mkdtempSync(join(tmpdir(), 'fitwerz-360-'));
  try {
    execFileSync('ffmpeg', ['-v', 'error', '-i', video, '-an',
      '-vf', `select='${picks.map(n => `eq(n,${n})`).join('+')}',scale='min(${MAX_WIDTH},iw)':-2`,
      '-fps_mode', 'passthrough', '-c:v', 'libwebp', '-quality', '82', join(temp, 'frame-%03d.webp')], { stdio: 'inherit' });
    const made = readdirSync(temp).length;
    if (made !== FRAMES) throw new Error(`ffmpeg wrote ${made} frames instead of ${FRAMES}. Nothing was changed.`);

    const out = join(root, id, slug);
    mkdirSync(out, { recursive: true });
    for (const file of readdirSync(out)) if (/^frame-\d+\.webp$/.test(file)) rmSync(join(out, file));
    for (let i = 0; i < FRAMES; i++) {
      // --reverse keeps the first frame (the front) and runs the rest the other way
      const from = reverse ? (FRAMES - i) % FRAMES : i;
      copyFileSync(join(temp, frameName(from + 1)), join(out, frameName(i + 1)));
    }
    console.log(`${FRAMES} frames written to assets/client/360/${id}/${slug}/`);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  scan();
}

const args = process.argv.slice(2), reverse = args.includes('--reverse');
const rest = args.filter(a => a !== '--reverse');
try {
  if (rest[0] === '--scan') scan();
  else if (rest.length === 3) make(...rest, reverse);
  else throw new Error('Usage: node scripts/make-360.mjs <video> <product> <colour> [--reverse]\n       node scripts/make-360.mjs --scan');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
