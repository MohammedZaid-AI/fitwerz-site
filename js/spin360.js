/* 360 drag spin inside Try Fit. Kept apart from js/site.js so converting a new client file does not erase it.
   It follows the product and colour shown in Try Fit, and only takes over when
   assets/client/360/manifest.json lists a full set of frames for that product and colour.
   Otherwise the client's Try Fit is left as it is. */
(() => {
const preview = document.getElementById('quickModelPreview');
const page = document.getElementById('productOverlay');
const label = document.getElementById('quickModelLabel');
const picture = document.getElementById('quickModelImage');
if (!preview || !page || !label || !picture) return;

const BASE = '/assets/client/360/';
const MIN_FRAMES = 24;            // fewer than this is a slideshow, not a turn
const TURN_MS = 9000;             // the one slow turn on open
const DRAG = .6;                  // degrees per pixel
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cache = new Map();          // key -> loaded images

let manifest = {}, view = null, shownKey = null, images = null, load = 0;
let angle = 0, zoom = false, panX = .5, panY = .5, drag = null, raf = 0;

const slug = colour => colour.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const wrap = deg => ((deg % 360) + 360) % 360;
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
// js/site.js keeps its state private, so this reads what it writes on the page
const activeKey = () => {
  if (page.hidden || preview.hidden) return null;
  const id = picture.dataset.productId, colour = label.textContent.split(' · ')[0];
  const key = `${id}/${slug(colour)}`;
  return manifest[key] >= MIN_FRAMES ? key : null;
};

function build() {
  const box = document.createElement('div');
  box.className = 'fw-spin';
  box.innerHTML = `
<div class="fw-model-image-wrap fw-spin-stage" tabindex="0" role="slider" aria-label="360 degree view. Drag sideways or use the left and right arrow keys to turn." aria-valuemin="0" aria-valuemax="359" aria-valuenow="0">
  <canvas></canvas>
  <div class="fw-view-hud"><span>360° VIEW</span><span class="fw-view-angle">0°</span></div>
  <div class="fw-spin-loading"><progress max="1" value="0" aria-label="Loading 360 view"></progress></div>
  <div class="fw-spin-hint" hidden>Drag to rotate</div>
</div>
<div class="fw-view-controls">
  <div class="fw-rotation-tools">
    <button class="fw-tool" type="button" data-spin="zoom" aria-pressed="false" aria-label="Toggle 2× zoom"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5M10.5 7.5v6m-3-3h6"/></svg><span>Zoom 2×</span></button>
    <button class="fw-tool" type="button" data-spin="reset" aria-label="Reset angle and zoom"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6"/><circle cx="12" cy="12" r="3"/></svg>Reset</button>
  </div>
  <p class="fw-spin-note">AI-made previews may differ from the real product.</p>
</div>`;
  preview.insertBefore(box, preview.querySelector('.fw-model-meta'));
  const q = s => box.querySelector(s);
  const v = { box, stage: q('.fw-spin-stage'), canvas: q('canvas'), degrees: q('.fw-view-angle'), loading: q('.fw-spin-loading'),
    progress: q('progress'), hint: q('.fw-spin-hint'), zoomButton: q('[data-spin="zoom"]') };

  v.zoomButton.addEventListener('click', () => setZoom(!zoom));
  q('[data-spin="reset"]').addEventListener('click', reset);
  v.stage.addEventListener('keydown', e => {
    if (!images) return;
    const step = 360 / images.length;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { touched(); angle = wrap((Math.round(angle / step) + (e.key === 'ArrowRight' ? 1 : -1)) * step); draw(); }
    else if (e.key === '+' || e.key === '=' || e.key === '-') setZoom(e.key !== '-');
    else if (e.key === 'Home') reset();
    else return;
    e.preventDefault();
  });
  v.stage.addEventListener('pointerdown', e => {
    if (!images || e.button !== 0 || drag) return;
    touched();
    // a finger may be starting a page scroll, so nothing moves until it goes sideways
    drag = { id: e.pointerId, mouse: e.pointerType === 'mouse', x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, on: e.pointerType === 'mouse', trail: [] };
    if (drag.on) capture(e);
  });
  v.stage.addEventListener('pointermove', e => {
    if (!images) return;
    if (!drag || drag.id !== e.pointerId) {
      if (zoom && e.pointerType === 'mouse') { const r = v.stage.getBoundingClientRect(); panX = clamp((e.clientX - r.left) / r.width, 0, 1); panY = clamp((e.clientY - r.top) / r.height, 0, 1); draw(); }
      return;
    }
    if (!drag.on) {
      const dx = Math.abs(e.clientX - drag.x), dy = Math.abs(e.clientY - drag.y);
      if (dx < 6 && dy < 6) return;
      if (dy > dx) { drag = null; return; }   // up or down: leave it to the page
      drag.on = true; drag.lastX = e.clientX; drag.lastY = e.clientY;
      capture(e);
    }
    const dx = e.clientX - drag.lastX, dy = e.clientY - drag.lastY;
    drag.lastX = e.clientX; drag.lastY = e.clientY;
    if (zoom && !drag.mouse) {       // zoomed on touch: the finger moves the picture
      panX = clamp(panX - dx / v.stage.clientWidth, 0, 1); panY = clamp(panY - dy / v.stage.clientHeight, 0, 1);
    } else {
      angle = wrap(angle - dx * DRAG);
      drag.trail.push({ t: e.timeStamp, angle: -dx * DRAG });
    }
    draw();
  });
  v.stage.addEventListener('pointerup', e => {
    if (!drag || drag.id !== e.pointerId) return;
    // speed over the last 100 ms only, so holding still and letting go does not fling
    const recent = drag.trail.filter(m => e.timeStamp - m.t < 100);
    drag = null; v.stage.classList.remove('fw-dragging');
    if (!calm.matches && recent.length) glide(clamp(recent.reduce((sum, m) => sum + m.angle, 0) / 100, -.9, .9));
  });
  const drop = e => { if (drag?.id === e.pointerId) { drag = null; v.stage.classList.remove('fw-dragging'); } };
  v.stage.addEventListener('pointercancel', drop);
  // a finger starts out captured by the canvas; only losing the stage's own capture ends the drag
  v.stage.addEventListener('lostpointercapture', e => { if (e.target === v.stage) drop(e); });
  new ResizeObserver(() => draw()).observe(v.stage);
  return v;

  function capture(e) {
    v.stage.classList.add('fw-dragging');
    try { v.stage.setPointerCapture(e.pointerId); } catch {}
  }
}

function draw() {
  if (!view || !images) return;
  const { canvas, stage } = view, width = stage.clientWidth, height = stage.clientHeight;
  if (!width || !height) return;
  const ratio = Math.min(devicePixelRatio || 1, 2), w = Math.round(width * ratio), h = Math.round(height * ratio);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const img = images[Math.round(angle / (360 / images.length)) % images.length];
  const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight) * (zoom ? 2 : 1);
  const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, w, h);
  context.drawImage(img, dw > w ? (w - dw) * panX : (w - dw) / 2, dh > h ? (h - dh) * panY : (h - dh) / 2, dw, dh);
  const degrees = Math.round(angle) % 360;
  view.degrees.textContent = `${degrees}°`;
  stage.setAttribute('aria-valuenow', degrees);
  stage.setAttribute('aria-valuetext', `${degrees} degrees`);
}

function halt() { cancelAnimationFrame(raf); raf = 0; }
function touched() { halt(); if (view) view.hint.hidden = true; }

function turn() {
  if (calm.matches || document.hidden || document.querySelector('.overlay.open')) { view.hint.hidden = false; return; }
  let start = null;
  const tick = now => {
    start ??= now;
    const done = Math.min(1, (now - start) / TURN_MS);
    angle = wrap(done * 360); draw();
    if (done < 1) raf = requestAnimationFrame(tick);
    else { raf = 0; view.hint.hidden = false; }
  };
  raf = requestAnimationFrame(tick);
}

// keeps turning after release and slows down smoothly
function glide(speed) {            // degrees per millisecond
  let last = performance.now();
  const tick = now => {
    const dt = clamp(now - last, 0, 50); last = now;
    angle = wrap(angle + speed * dt); speed *= Math.exp(-dt / 325); draw();
    raf = Math.abs(speed) > .01 ? requestAnimationFrame(tick) : 0;
  };
  halt(); raf = requestAnimationFrame(tick);
}

function setZoom(on) {
  if (!images) return;
  touched();
  zoom = on; panX = panY = .5;
  view.zoomButton.setAttribute('aria-pressed', String(on));
  view.zoomButton.querySelector('span').textContent = on ? 'Zoom out' : 'Zoom 2×';
  view.stage.classList.toggle('fw-zoomed', on);
  draw();
}

function reset() { if (!images) return; setZoom(false); angle = 0; draw(); }

function stop() {
  load++; halt(); drag = null; images = null;
  preview.classList.remove('fw-spin-on');
  view?.box.remove(); view = null; zoom = false; angle = 0;
}

async function start(key) {
  const token = load, count = manifest[key];
  view = build();
  preview.classList.add('fw-spin-on');
  const rotating = document.querySelector('#fwSpin[aria-pressed="true"]');
  if (rotating) rotating.click();      // the client's own auto rotate
  let frames = cache.get(key);
  if (!frames) {
    let done = 0;
    try {
      frames = await Promise.all(Array.from({ length: count }, async (_, i) => {
        const img = new Image();
        img.src = `${BASE}${key}/frame-${String(i + 1).padStart(3, '0')}.webp`;
        await img.decode();
        if (token === load) view.progress.value = ++done / count;
        return img;
      }));
    } catch {
      // a missing frame: never show part of a turn, go back to the client's Try Fit
      delete manifest[key];
      if (token === load) stop();
      return;
    }
    cache.set(key, frames);
  }
  if (token !== load) return;
  images = frames;
  view.loading.hidden = true;
  view.canvas.setAttribute('aria-hidden', 'true');
  draw();
  turn();
}

function sync() {
  const key = activeKey();
  if (key === shownKey) return;
  shownKey = key;
  stop();
  if (key) start(key);
}

const watch = new MutationObserver(sync);
watch.observe(preview, { attributes: true, attributeFilter: ['hidden'] });
watch.observe(page, { attributes: true, attributeFilter: ['hidden'] });
watch.observe(label, { childList: true, characterData: true, subtree: true });   // rewritten on a product or colour change

// stop moving when the tab is hidden, the page is left, or a drawer opens on top
const pause = () => { halt(); if (view && images) view.hint.hidden = false; };
document.addEventListener('visibilitychange', () => { if (document.hidden && raf) pause(); });
addEventListener('pagehide', pause);
const drawers = new MutationObserver(() => { if (raf && document.querySelector('.overlay.open')) pause(); });
document.querySelectorAll('.overlay').forEach(el => drawers.observe(el, { attributes: true, attributeFilter: ['class'] }));

fetch(BASE + 'manifest.json').then(r => r.ok ? r.json() : {}).then(list => { manifest = list; sync(); }).catch(() => {});
})();
