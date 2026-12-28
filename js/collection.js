/* The collection, the product popup (Product view, Try Fit, Fabric Microscope) and the compare popup.
   Ported from the client's reference (FITWERZ_Visual_Order_Tracking.html): the fw... names match it.
   shop.js passes in the glue (dialogs, bag, saved list) and owns every [data-product] and [data-save] click. */
window.FITWERZ.collection = glue => {
'use strict';
const { products: catalog, sizes, sizeChart, fabrics } = window.FITWERZ;
const $ = id => document.getElementById(id);
const all = s => document.querySelectorAll(s);
const money = n => '₹' + n.toLocaleString('en-IN');
const product = id => catalog.find(p => p.id === id);
const fabricName = p => fabrics[p.fabric];
const photo = p => `assets/img/shop/${p.id}.webp`;
const macro = p => `assets/img/micro/${p.id}.webp`;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = () => matchMedia('(max-width:760px)').matches;
const canHover = matchMedia('(any-hover: hover) and (any-pointer: fine)').matches;
const productDialog = $('productOverlay'), compareDialog = $('compareOverlay'), grid = $('grid');
const shot = p => `<img class="shot" src="${photo(p)}" width="512" height="512" loading="lazy" alt="${p.name}">`;

let category = 'All', current = null, currentSize = '', tryFitMode = false;
let fwFeatureMode = 'product', fwMicroLevel = 1, fwMicroZone = 'overview', fwMicroTouch = null;

/* ---------- cards ---------- */
let fwHomeOrder = [], fwHomeVisible = [], fwHomeSort = 'featured', fwHomeHovered = false, fwHomeHoldUntil = 0, fwHomeAutoPaused = calm();
function fwHomeChoices(p) {
  if (fwHomeSort !== 'featured') return [p];
  return fwHomeVisible.filter(x => x.category === p.category);
}
function fwHomeHasRotation() {
  return fwHomeSort === 'featured' && fwHomeVisible.some(p => fwHomeChoices(p).length > 1);
}
function fwHomeUpdateAutoControl() {
  const button = $('fwAutoColour');
  button.hidden = !fwHomeHasRotation();
  button.setAttribute('aria-label', fwHomeAutoPaused ? 'Resume automatic colour cycling' : 'Pause automatic colour cycling');
  $('fwAutoColourLabel').textContent = fwHomeAutoPaused ? 'Play colours' : 'Pause colours';
  $('fwAutoColourIcon').innerHTML = fwHomeAutoPaused ? '<path d="m8 5 12 7-12 7z"/>' : '<path d="M9 5v14M15 5v14"/>';
}
function fwHomeCard(p, slot, changing) {
  const available = fwHomeChoices(p), saved = glue.isSaved(p.id);
  const swatches = available.length > 1 ? `<div class="fw-home-swatches" role="group" aria-label="Available colours and styles">${available.map(x => `<button class="fw-home-swatch" type="button" data-fw-home-slot="${slot}" data-fw-home-colour="${x.id}" style="--swatch:${x.hex}" aria-pressed="${x.id === p.id}" title="${x.name} · ${x.color}" aria-label="Show ${x.name} in ${x.color}"><i aria-hidden="true"></i></button>`).join('')}<span class="fw-home-colour-name">${p.color}</span></div>`
    : `<span class="swatch"><i class="dot" style="background:${p.hex}"></i>${p.color}</span>`;
  // the model photo has no src until the card is hovered or focused, and is never made on phones
  const model = canHover ? `<img class="fw-hover-fit-model" data-src="${fwAngleSource(p.id, 0)}" width="553" height="940" alt="" aria-hidden="true" draggable="false">` : '';
  return `<article class="card${changing ? ' fw-home-changing' : ''}" data-fw-card-slot="${slot}" data-fw-product-id="${p.id}"><div class="product-photo"><button class="image-action" data-product="${p.id}" aria-label="View ${p.name} in ${p.color}">${shot(p)}${model}</button><button class="wish ${saved ? 'on' : ''}" data-save="${p.id}" aria-label="${saved ? 'Remove from saved items' : 'Save item'} · ${p.name}" aria-pressed="${saved}">${saved ? '♥' : '♡'}</button></div><div class="info"><h3 class="name">${p.name}</h3><p class="fabric">${fabricName(p)} · ${p.color}</p><div class="price-row"><span class="price">${money(p.price)}</span>${swatches}</div><button class="quick" data-product="${p.id}" aria-label="Quick view ${p.name} in ${p.color}">Quick view · select size</button></div></article>`;
}
function fwHomeDraw(changed = new Set()) {
  grid.innerHTML = fwHomeOrder.length ? fwHomeOrder.map((id, i) => fwHomeCard(product(id), i, changed.has(i))).join('')
    : '<div class="empty">No products match. <button type="button" class="text-button" data-act="clear-filters">Clear filters</button></div>';
  fwHomeUpdateAutoControl();
}
function fwHomeSetList(list, sort) {
  const nextIds = list.map(p => p.id);
  const same = sort === fwHomeSort && nextIds.length === fwHomeOrder.length && nextIds.every(id => fwHomeOrder.includes(id));
  fwHomeVisible = list; fwHomeSort = sort; if (!same) fwHomeOrder = nextIds;
  fwHomeDraw();
}
function fwHomeRotate() {
  if (fwHomeAutoPaused || !fwHomeHasRotation() || fwHomeHovered || Date.now() < fwHomeHoldUntil || document.hidden || document.querySelector('dialog[open]') || grid.contains(document.activeElement)) return;
  const old = fwHomeOrder.slice(), changed = new Set(), groups = new Map();
  old.forEach((id, i) => { const c = product(id).category; if (!groups.has(c)) groups.set(c, []); groups.get(c).push(i); });
  // each category cycles only through the products on screen: no duplicates and no invented colours
  groups.forEach(indices => { if (indices.length < 2) return; indices.forEach((slot, i) => { fwHomeOrder[slot] = old[indices[(i + 1) % indices.length]]; if (fwHomeOrder[slot] !== old[slot]) changed.add(slot); }); });
  if (changed.size) fwHomeDraw(changed);
}
function fwHomePick(slot, id) {
  slot = Number(slot);
  if (!Number.isInteger(slot) || slot < 0 || slot >= fwHomeOrder.length) return;
  const shown = product(fwHomeOrder[slot]), choice = product(id), other = fwHomeOrder.indexOf(id);
  if (!shown || !choice || other < 0 || choice.category !== shown.category || !fwHomeChoices(shown).includes(choice)) return;
  fwHomeHoldUntil = Date.now() + 10000;
  if (other !== slot) { [fwHomeOrder[slot], fwHomeOrder[other]] = [fwHomeOrder[other], fwHomeOrder[slot]]; fwHomeDraw(new Set([slot, other])); }
  grid.querySelector(`[data-fw-home-slot="${slot}"][data-fw-home-colour="${id}"]`)?.focus({ preventScroll: true });
}
$('fwAutoColour').addEventListener('click', () => { fwHomeAutoPaused = !fwHomeAutoPaused; fwHomeUpdateAutoControl(); });
grid.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') fwHomeHovered = true; });
grid.addEventListener('pointerleave', () => { fwHomeHovered = false; });
grid.addEventListener('pointerdown', () => { fwHomeHoldUntil = Date.now() + 10000; });
grid.addEventListener('click', e => {
  const b = e.target.closest('[data-fw-home-colour]');
  if (b) fwHomePick(b.dataset.fwHomeSlot, b.dataset.fwHomeColour);
});
// shown only once it has loaded, so the panel never goes blank under the pointer
async function loadModel(e) {
  if (e.pointerType === 'touch') return;
  const img = e.target.closest?.('.image-action')?.querySelector('.fw-hover-fit-model');
  if (!img || img.src) return;
  img.src = img.dataset.src;
  try { await img.decode(); img.classList.add('loaded'); } catch { img.removeAttribute('src'); }
}
grid.addEventListener('pointerover', loadModel);
grid.addEventListener('focusin', loadModel);

/* ---------- filters ---------- */
function renderCatalog() {
  const q = $('search').value.toLowerCase().trim(), f = $('fabric-filter').value, c = $('colour-filter').value, sort = $('sort').value;
  const list = catalog.filter(p => (category === 'All' || p.category === category) && (!f || p.fabric === f) && (!c || p.color.includes(c)) && (!q || [p.name, p.category, fabricName(p), p.color].join(' ').toLowerCase().includes(q)));
  if (sort === 'low') list.sort((a, b) => a.price - b.price);
  if (sort === 'high') list.sort((a, b) => b.price - a.price);
  $('collection-title').textContent = category === 'All' ? 'The FITWERZ collection' : category;
  $('results').textContent = `${list.length} proposed product${list.length !== 1 ? 's' : ''}`;
  all('.tab').forEach(b => { const active = b.dataset.category === category; b.classList.toggle('active', active); b.setAttribute('aria-pressed', active); });
  fwHomeSetList(list, sort);
}
// a tab keeps the search and dropdowns; a category link from elsewhere starts afresh
function setCategory(value, fromTab) {
  category = value;
  if (!fromTab) { $('search').value = ''; $('fabric-filter').value = ''; $('colour-filter').value = ''; }
  renderCatalog();
}
// the fabric cards
function showFabric(key) {
  category = 'All';
  $('search').value = ''; $('colour-filter').value = ''; $('fabric-filter').value = key;
  renderCatalog();
}
Object.entries(fabrics).forEach(([key, name]) => $('fabric-filter').add(new Option(name, key)));
$('search').addEventListener('input', renderCatalog);
['fabric-filter', 'colour-filter', 'sort'].forEach(id => $(id).addEventListener('change', renderCatalog));

/* ---------- product popup ---------- */
function showDetails(p) {
  $('quickComposition').textContent = `${fabricName(p)}. Fabric details to be confirmed.`;
  const vest = p.category === 'Vests', ranges = sizeChart[vest ? 'chest' : 'waist'];
  $('quickChart').innerHTML = `<table><thead><tr><th>Size</th><th>${vest ? 'Chest (in)' : 'Waist (in)'}</th></tr></thead><tbody>${sizes.map((s, k) => `<tr><td>${s}</td><td>${ranges[k].join('–')}</td></tr>`).join('')}</tbody></table>`;
  $('quickColors').innerHTML = catalog.filter(x => x.category === p.category).map(x => `<button type="button" class="fw-variant ${x.id === p.id ? 'active' : ''}" data-product="${x.id}" aria-pressed="${x.id === p.id}" title="${x.name} · ${x.color}" aria-label="View ${x.name} in ${x.color}"><span class="fw-variant-swatch" style="background:${x.hex}" aria-hidden="true"></span><span>${x.color}</span></button>`).join('');
  showSimilar(p);
  $('pinInput').value = ''; $('pinResult').textContent = '';
}

/* ---------- similar products: the same category first, then the rest ---------- */
const similarRow = $('quickSimilar'), similarPrev = $('similarPrev'), similarNext = $('similarNext');
function showSimilar(p) {
  const list = catalog.filter(x => x.id !== p.id).sort((a, b) => (b.category === p.category) - (a.category === p.category)).slice(0, 5);
  similarRow.innerHTML = list.map(x => `<button type="button" class="fw-similar-card" data-product="${x.id}"><img src="${photo(x)}" width="512" height="512" loading="lazy" alt=""><span class="fw-similar-name">${x.name}</span><span class="fw-similar-fabric">${fabricName(x)} · ${x.color}</span><span class="fw-similar-price">${money(x.price)}</span></button>`).join('');
}
function similarArrows() {
  const atStart = similarRow.scrollLeft <= 1, atEnd = similarRow.scrollLeft >= similarRow.scrollWidth - similarRow.clientWidth - 1;
  const lost = (atStart && document.activeElement === similarPrev) || (atEnd && document.activeElement === similarNext);
  similarPrev.disabled = atStart; similarNext.disabled = atEnd;
  // a disabled button drops the focus: hand it to the other arrow
  if (lost) (atStart ? similarNext : similarPrev).focus({ preventScroll: true });
}
function similarStep(direction) {
  const step = similarRow.firstElementChild.offsetWidth + 10;
  similarRow.scrollBy({ left: direction * step * Math.max(1, Math.floor(similarRow.clientWidth / step)), behavior: calm() ? 'auto' : 'smooth' });
}
similarRow.addEventListener('scroll', similarArrows, { passive: true });
// the row has no width until the popup is shown
new ResizeObserver(similarArrows).observe(similarRow);
similarPrev.addEventListener('click', () => similarStep(-1));
similarNext.addEventListener('click', () => similarStep(1));

/* ---------- Try Fit viewer ---------- */
let fwDeg = 0, fwSpoken = 0, fwShownSet = null, fwTurnFrame = null, fwSpinTimer = null, fwZoomLocked = false, fwHovered = false, fwDrag = null, fwHoverSuppressed = false, fwPanX = 50, fwPanY = 50;
const fwAngleNames = ['Front', 'Right', 'Back', 'Left'];
const fwAngleDegrees = [0, 90, 180, 270];
// per product: its angle photos, and its real 360 frames if assets/img/model360/<id>/ has them
const fwPhotoSets = new Map(), fwFrameSets = new Map();
const fwStage = $('fwModelStage');
// the front photo arrives after the first draw: draw again
$('quickModelImage').addEventListener('load', () => fwRender());
function fwClamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
function fwAngleSource(id, index) {
  const view = fwAngleNames[index].toLowerCase();
  return product(id).angles.includes(view) ? `assets/img/model/${id}-${view}.webp` : undefined;
}
function fwAvailableAngles(id) { return [0, 1, 2, 3].filter(i => fwAngleSource(id, i)); }
// the next of these angles (degrees, ascending) in that direction, looping
function fwNextStop(stops, direction) {
  const found = direction > 0 ? stops.find(d => d > fwDeg + .5) : stops.findLast(d => d < fwDeg - .5);
  return found ?? stops.at(direction > 0 ? 0 : -1);
}
// arrow keys. Where only whole pictures show, step from the one on screen, so a press always changes it
function fwStepKey(direction) {
  const set = fwSet(current.id), stops = set.list.map(l => l.deg);
  if (set.frames || calm()) fwDeg = stops.reduce((a, b) => fwGap(b, fwDeg) < fwGap(a, fwDeg) ? b : a);
  fwDeg = fwNextStop(stops, direction);
  fwRender();
}
const fwNamedStops = id => fwAvailableAngles(id).map(i => fwAngleDegrees[i]);
const fwGap = (a, b) => Math.abs((a - b + 540) % 360 - 180);
function fwUpdateAngleControls(id) {
  const angles = fwAvailableAngles(id);
  all('[data-fw-angle]').forEach(b => { b.hidden = !angles.includes(Number(b.dataset.fwAngle)); b.parentElement.style.setProperty('--fw-angle-count', angles.length); });
}
// only the open product's photos are ever fetched. Front is the viewer's own <img>, the rest are stacked on it
function fwPhotos(id) {
  const front = $('quickModelImage');
  setPicture(front, id, fwAngleSource(id, 0));
  if (!fwPhotoSets.has(id)) fwPhotoSets.set(id, { frames: false, list: fwAvailableAngles(id).map(i => {
    let img = front;
    if (i) {
      img = Object.assign(new Image(), { className: 'fw-layer', alt: '', draggable: false, src: fwAngleSource(id, i) });
      img.decode().then(() => fwRender(), () => {});
    }
    return { deg: fwAngleDegrees[i], img };
  }) });
  return fwPhotoSets.get(id);
}
// fwPhotos runs either way: it keeps the viewer's own <img> on the open product
const fwSet = id => { const photos = fwPhotos(id); return fwFrameSets.get(id) || photos; };
const fwReady = set => set.list.every(l => l.img.complete && l.img.naturalWidth);
// a real 360 set is frame-01.webp, frame-02.webp ... with no gaps, 12 or more. Looked for when the visitor first turns the model
async function fwLoadFrames(id) {
  if (fwFrameSets.has(id)) return;
  fwFrameSets.set(id, null);
  const images = [];
  for (let n = 1; n <= 360; n++) {
    const img = Object.assign(new Image(), { className: 'fw-layer', alt: '', draggable: false, src: `assets/img/model360/${id}/frame-${String(n).padStart(2, '0')}.webp` });
    try { await img.decode(); } catch { break; }
    // the visitor moved on: stop fetching, and look again next time
    if (current?.id !== id) { fwFrameSets.delete(id); return; }
    images.push(img);
  }
  if (images.length < 12) return;
  fwFrameSets.set(id, { frames: true, list: images.map((img, i) => ({ deg: i * 360 / images.length, img })) });
  if (current?.id === id) fwRender();
}
// draws fwDeg: two neighbouring photos cross faded, or one whole frame
function fwRender(announce = true) {
  if (!current || !tryFitMode) return;
  const set = fwSet(current.id), { list, frames } = set, front = $('quickModelImage');
  if (fwShownSet !== set) {
    fwStage.querySelectorAll('.fw-layer').forEach(img => img.remove());
    fwStage.append(...list.map(l => l.img).filter(img => img !== front));
    // cached layers still carry their last opacity: start from the front, so a slow load never shows a stale or blank stage
    for (const img of new Set([front, ...list.map(l => l.img)])) img.style.opacity = img === front && !frames ? '1' : '0';
    fwShownSet = set;
  }
  let low = list.findLastIndex(l => l.deg <= fwDeg + .001), high = (low + 1) % list.length, t = 0;
  if (!frames && !calm()) {
    t = (fwDeg - list[low].deg) / ((list[high].deg - list[low].deg + 360) % 360 || 360);
    t = fwClamp(t, 0, 1);
  } else low = list.reduce((best, l, i) => fwGap(l.deg, fwDeg) < fwGap(list[best].deg, fwDeg) ? i : best, 0);
  const under = list[low].img, over = t ? list[high].img : null;
  // a photo still loading keeps the last picture on screen rather than a blank one
  if ([under, over].every(img => !img || (img.complete && img.naturalWidth))) {
    const fade = t * t * (3 - 2 * t);
    for (const img of new Set([front, ...list.map(l => l.img)])) {
      img.style.opacity = img === under ? '1' : img === over ? String(fade) : '0';
      img.style.zIndex = img === over ? '1' : '0';
    }
  }
  const names = frames ? [0, 1, 2, 3] : fwAvailableAngles(current.id);
  const shown = frames || calm() ? list[low].deg : fwDeg;
  const near = names.reduce((a, b) => fwGap(fwAngleDegrees[b], shown) < fwGap(fwAngleDegrees[a], shown) ? b : a);
  let text = `${fwAngleNames[near]} · ${fwAngleDegrees[near]}°`;
  if (fwGap(fwAngleDegrees[near], shown) > (frames ? 180 / list.length : 1)) {
    const from = names.findLast(i => fwAngleDegrees[i] <= shown), to = names[(names.indexOf(from) + 1) % names.length];
    text = `${fwAngleNames[from]} to ${fwAngleNames[to]} · ${Math.round(shown) % 360}°`;
  }
  const write = (id, value) => { if ($(id).textContent !== value) $(id).textContent = value; };
  write('fwModelAngle', text);
  write('fwViewAngleCount', frames ? `360° VIEW · ${list.length} FRAMES` : `3D VIEW · ${list.length} ANGLES`);
  write('fwTurnNote', frames ? '' : `360° preview built from ${list.length} AI generated angles.`);
  front.alt = `${fwAngleNames[near]} view of adult model wearing ${current.name} in ${current.color}`;
  all('[data-fw-angle]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.fwAngle) === near)));
  // spoken only when the nearest named view changes, never per frame
  if (near !== fwSpoken && announce) $('quickModelStatus').textContent = `${fwAngleNames[near]} view.`;
  fwSpoken = near;
}
function fwStopSpin() {
  if (fwSpinTimer !== null) { clearInterval(fwSpinTimer); fwSpinTimer = null; }
  if (fwTurnFrame !== null) { cancelAnimationFrame(fwTurnFrame); fwTurnFrame = null; }
  $('fwTurn').setAttribute('aria-pressed', 'false');
  $('fwSpin').setAttribute('aria-pressed', 'false'); $('fwSpinLabel').textContent = 'Auto rotate';
}
// 360: a slow endless turn, about 10 s a lap. With reduced motion it steps whole photos instead
function fwStartTurn() {
  fwStopSpin(); fwResetZoom();
  $('fwTurn').setAttribute('aria-pressed', 'true');
  fwLoadFrames(current.id);
  let last = performance.now(), wait = 0;
  const tick = now => {
    if (!tryFitMode || !productDialog.open) { fwStopSpin(); return; }
    const dt = fwClamp(now - last, 0, 50); last = now;
    fwTurnFrame = requestAnimationFrame(tick);
    if (!fwReady(fwSet(current.id))) return;
    if (!calm()) fwDeg = (fwDeg + dt * .036) % 360;
    else if ((wait += dt) >= 1400) { wait = 0; fwDeg = fwNextStop(fwNamedStops(current.id), 1); }
    else return;
    fwRender();
  };
  fwTurnFrame = requestAnimationFrame(tick);
}
function fwApplyZoom() {
  const show = (fwZoomLocked || (fwHovered && !fwHoverSuppressed)) && (!fwDrag || fwDrag.pan);
  fwStage.classList.toggle('fw-zoomed', show);
  fwStage.style.touchAction = fwZoomLocked ? 'none' : 'pan-y';
  fwStage.style.setProperty('--fw-zoom', show ? '2' : '1');
  fwStage.style.setProperty('--fw-x', fwPanX + '%');
  fwStage.style.setProperty('--fw-y', fwPanY + '%');
  $('fwZoom').setAttribute('aria-pressed', String(fwZoomLocked));
  $('fwZoomLabel').textContent = fwZoomLocked ? 'Zoom out' : 'Zoom 2×';
}
function fwResetZoom() {
  fwZoomLocked = false; fwHovered = false; fwHoverSuppressed = false; fwPanX = 50; fwPanY = 50; fwApplyZoom();
}
// another product's picture must never sit under this product's name while the new file loads
function setPicture(img, id, src) {
  if (img.dataset.productId !== id) { img.removeAttribute('src'); img.dataset.productId = id; }
  if (img.getAttribute('src') !== src) img.src = src;
}
function fwSetAngle(index, announce = true) {
  if (!current || !tryFitMode || !fwAngleSource(current.id, index)) return;
  fwDeg = fwAngleDegrees[index];
  fwRender(false);
  if (announce) $('quickModelStatus').textContent = `${fwAngleNames[index]} view: ${current.name}, ${current.color}.`;
}
function fwSelectAngle(index, announce = true) {
  fwStopSpin(); fwResetZoom(); fwSetAngle(index, announce);
}
function fwLocatePointer(e) {
  const r = fwStage.getBoundingClientRect(), img = $('quickModelImage');
  // the displayed image's untransformed box, without the letterboxed margins
  const iw = img.offsetWidth || r.width, ih = img.offsetHeight || r.height;
  const left = r.left + (r.width - iw) / 2, top = r.top + (r.height - ih) / 2;
  fwPanX = fwClamp((e.clientX - left) / Math.max(iw, 1) * 100, 0, 100);
  fwPanY = fwClamp((e.clientY - top) / Math.max(ih, 1) * 100, 0, 100);
}
function fwToggleZoom() {
  fwStopSpin();
  fwZoomLocked = !fwZoomLocked; fwHoverSuppressed = !fwZoomLocked;
  fwHovered = false; fwPanX = 50; fwPanY = 50; fwApplyZoom();
  $('quickModelStatus').textContent = fwZoomLocked ? 'Zoom locked at 2 times. Move pointer to inspect.' : 'Zoom reset.';
}
function fwToggleSpin() {
  if (fwSpinTimer !== null) { fwStopSpin(); return; }
  fwStopSpin(); fwResetZoom();
  $('fwSpin').setAttribute('aria-pressed', 'true'); $('fwSpinLabel').textContent = 'Pause rotation';
  fwSpinTimer = setInterval(() => { if (!tryFitMode || !productDialog.open) { fwStopSpin(); return; } fwSetAngle(fwAngleDegrees.indexOf(fwNextStop(fwNamedStops(current.id), 1)), false); }, 1100);
}
function fwResetViewer() {
  fwStopSpin(); fwDrag = null; fwStage.classList.remove('fw-dragging'); fwResetZoom();
}
fwStage.addEventListener('pointerenter', e => {
  // the 360 turn keeps going under the pointer: no hover zoom until it stops
  if (e.pointerType !== 'mouse' || fwTurnFrame !== null) return;
  fwHovered = true; fwHoverSuppressed = false; fwLocatePointer(e);
  fwStopSpin(); fwApplyZoom();
});
fwStage.addEventListener('pointerleave', () => {
  if (!fwDrag) { fwHovered = false; fwHoverSuppressed = false; if (!fwZoomLocked) { fwPanX = 50; fwPanY = 50; } fwApplyZoom(); }
});
fwStage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !tryFitMode) return;
  fwStopSpin();
  fwDrag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, turnX: null, deg: fwDeg, moved: false, pan: fwZoomLocked && e.pointerType !== 'mouse' };
  fwStage.classList.add('fw-dragging');
  if (fwDrag.pan) fwLocatePointer(e);
  else { fwZoomLocked = false; fwHovered = false; fwHoverSuppressed = true; }
  try { fwStage.setPointerCapture(e.pointerId); } catch {}
  fwApplyZoom();
});
fwStage.addEventListener('pointermove', e => {
  if (fwDrag && fwDrag.id === e.pointerId) {
    const dx = e.clientX - fwDrag.startX;
    if (Math.abs(dx) > 10 || Math.abs(e.clientY - fwDrag.startY) > 10) fwDrag.moved = true;
    if (fwDrag.pan) { fwLocatePointer(e); fwStage.style.setProperty('--fw-zoom', '2'); fwStage.style.setProperty('--fw-x', fwPanX + '%'); fwStage.style.setProperty('--fw-y', fwPanY + '%'); return; }
    // the photo follows the finger: .75 degrees a pixel, counted from where the sideways drag began
    if (fwDrag.turnX === null) { if (Math.abs(dx) <= 10) return; fwDrag.turnX = fwDrag.startX + Math.sign(dx) * 10; fwLoadFrames(current.id); }
    fwDeg = ((fwDrag.deg - (e.clientX - fwDrag.turnX) * .75) % 360 + 360) % 360;
    fwRender();
    return;
  }
  if (e.pointerType === 'mouse' && fwTurnFrame === null) { fwHovered = true; fwLocatePointer(e); fwApplyZoom(); }
});
function fwFinishDrag(e, cancelled = false) {
  if (!fwDrag || fwDrag.id !== e.pointerId) return;
  const moved = fwDrag.moved, pan = fwDrag.pan; fwDrag = null;
  fwStage.classList.remove('fw-dragging');
  try { if (fwStage.hasPointerCapture(e.pointerId)) fwStage.releasePointerCapture(e.pointerId); } catch {}
  if (!cancelled && !moved && e.pointerType !== 'mouse' && !pan) fwToggleZoom();
  else if (!cancelled && e.pointerType === 'mouse') { fwHovered = true; fwHoverSuppressed = false; fwLocatePointer(e); }
  else if (!fwZoomLocked) fwHovered = false;
  fwApplyZoom();
}
fwStage.addEventListener('pointerup', e => fwFinishDrag(e));
fwStage.addEventListener('pointercancel', e => fwFinishDrag(e, true));
fwStage.addEventListener('lostpointercapture', e => fwFinishDrag(e, true));
fwStage.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); fwStopSpin(); fwResetZoom(); fwStepKey(e.key === 'ArrowRight' ? 1 : -1); }
  else if (e.key === '+' || e.key === '=' || e.key === '-') { e.preventDefault(); if ((e.key === '-' && fwZoomLocked) || (e.key !== '-' && !fwZoomLocked)) fwToggleZoom(); }
  else if (e.key === 'Home') { e.preventDefault(); fwSelectAngle(0); }
});
all('[data-fw-angle]').forEach(b => b.addEventListener('click', () => fwSelectAngle(Number(b.dataset.fwAngle))));
$('fwSpin').addEventListener('click', fwToggleSpin);
$('fwTurn').addEventListener('click', () => { if (fwTurnFrame !== null) fwStopSpin(); else fwStartTurn(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) fwStopSpin(); });
$('fwZoom').addEventListener('click', fwToggleZoom);
$('fwReset').addEventListener('click', () => fwSelectAngle(0));

/* ---------- Fabric Microscope ---------- */
let fwMicroX = 50, fwMicroY = 50;
const fwMicroStage = $('fwMicroStage');
function fwMicroApply() {
  fwMicroStage.classList.toggle('fw-micro-zoomed', fwMicroLevel > 1);
  fwMicroStage.style.setProperty('--fw-micro-scale', String(fwMicroLevel));
  fwMicroStage.style.setProperty('--fw-micro-x', fwMicroX + '%');
  fwMicroStage.style.setProperty('--fw-micro-y', fwMicroY + '%');
  $('fwMicroRange').value = String(fwMicroLevel);
  $('fwMicroRange').setAttribute('aria-valuetext', fwMicroLevel + ' times');
  $('fwMicroScaleValue').textContent = fwMicroLevel + '×';
}
function fwMicroStopTouch() {
  if (fwMicroTouch === null) return;
  const id = fwMicroTouch; fwMicroTouch = null;
  try { if (fwMicroStage.hasPointerCapture(id)) fwMicroStage.releasePointerCapture(id); } catch {}
}
function fwMicroSetZone(zone) {
  if (!current || !['overview', 'texture', 'trim', 'finish'].includes(zone)) return;
  fwMicroZone = zone;
  const picked = { overview: [1, 50, 50], texture: [2, 52, 54], trim: [2, 50, 18], finish: [2, ...current.stitch] }[zone];
  [fwMicroLevel, fwMicroX, fwMicroY] = picked;
  all('[data-fw-zone]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.fwZone === zone)));
  $('fwMicroCaption').textContent = zone === 'overview' ? 'MACRO VIEW' : zone === 'texture' ? 'FABRIC TEXTURE' : zone === 'trim' ? (current.category === 'Vests' ? 'NECKLINE' : 'WAISTBAND') : 'STITCHING / FINISH';
  fwMicroApply();
  $('quickModelStatus').textContent = `${$('fwMicroCaption').textContent} detail: ${current.name}.`;
}
function fwMicroRender() {
  if (!current) return;
  const img = $('fwMicroImage');
  setPicture(img, current.id, macro(current));
  img.alt = `Illustrative macro photograph of ${current.name} in ${current.color}`;
  $('fwMicroTrim').textContent = current.category === 'Vests' ? 'Neckline' : 'Waistband';
  fwMicroStopTouch(); fwMicroSetZone('overview');
}
function fwFeatureIndicators(mode) {
  fwFeatureMode = mode;
  $('fwMicroPreview').hidden = mode !== 'micro';
  $('fwMicroTab').setAttribute('aria-pressed', String(mode === 'micro'));
  if (mode !== 'micro') fwMicroStopTouch();
}
function fwSelectMicro() {
  if (!current) return;
  setTryFitMode(false, false);
  $('quickPhoto').hidden = true;
  $('quickProductView').setAttribute('aria-pressed', 'false');
  fwFeatureIndicators('micro');
  fwMicroRender();
}
function fwMicroLocate(e) {
  const r = fwMicroStage.getBoundingClientRect(), img = $('fwMicroImage'), iw = img.offsetWidth || r.width, ih = img.offsetHeight || r.height;
  fwMicroX = fwClamp((e.clientX - r.left - (r.width - iw) / 2) / Math.max(1, iw) * 100, 0, 100);
  fwMicroY = fwClamp((e.clientY - r.top - (r.height - ih) / 2) / Math.max(1, ih) * 100, 0, 100);
  fwMicroApply();
}
fwMicroStage.addEventListener('pointermove', e => { if (fwFeatureMode === 'micro' && fwMicroLevel > 1 && (e.pointerType === 'mouse' || e.pointerType === 'pen' || fwMicroTouch === e.pointerId)) fwMicroLocate(e); });
fwMicroStage.addEventListener('pointerdown', e => { if (fwFeatureMode !== 'micro' || fwMicroLevel <= 1 || e.pointerType !== 'touch') return; fwMicroTouch = e.pointerId; try { fwMicroStage.setPointerCapture(e.pointerId); } catch {} fwMicroLocate(e); });
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) fwMicroStage.addEventListener(name, e => { if (fwMicroTouch === e.pointerId) fwMicroStopTouch(); });
fwMicroStage.addEventListener('keydown', e => {
  if (fwFeatureMode !== 'micro') return;
  if (e.key === '+' || e.key === '=' || e.key === '-') { e.preventDefault(); fwMicroLevel = fwClamp(fwMicroLevel + (e.key === '-' ? -1 : 1), 1, 5); fwMicroApply(); }
  else if (fwMicroLevel > 1 && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) { e.preventDefault(); fwMicroX = fwClamp(fwMicroX + (e.key === 'ArrowLeft' ? -10 : e.key === 'ArrowRight' ? 10 : 0), 0, 100); fwMicroY = fwClamp(fwMicroY + (e.key === 'ArrowUp' ? -10 : e.key === 'ArrowDown' ? 10 : 0), 0, 100); fwMicroApply(); }
  else if (e.key === 'Home') { e.preventDefault(); fwMicroSetZone('overview'); }
});
$('fwMicroRange').addEventListener('input', e => { fwMicroLevel = fwClamp(Number(e.target.value) || 1, 1, 5); fwMicroApply(); });
all('[data-fw-zone]').forEach(b => b.addEventListener('click', () => { if (fwFeatureMode === 'micro') fwMicroSetZone(b.dataset.fwZone); }));
$('fwMicroTab').addEventListener('click', fwSelectMicro);

/* ---------- opening the popup and switching modes ---------- */
function setTryFitMode(show, announce = true) {
  tryFitMode = Boolean(show && current);
  fwFeatureIndicators(tryFitMode ? 'tryfit' : 'product');
  $('quickPhoto').hidden = tryFitMode;
  $('quickModelPreview').hidden = !tryFitMode;
  $('quickProductView').setAttribute('aria-pressed', String(!tryFitMode));
  $('quickTryFit').setAttribute('aria-pressed', String(tryFitMode));
  $('quickTryFitAction').setAttribute('aria-pressed', String(tryFitMode));
  $('quickFitActionText').textContent = tryFitMode ? 'Back to product view' : 'Try Fit · see on a model';
  if (tryFitMode) {
    // a new product starts at the front, unless the 360 turn is running: then it carries on
    const turning = fwTurnFrame !== null;
    if ($('quickModelImage').dataset.productId !== current.id) { fwResetViewer(); if (!turning) fwDeg = 0; }
    fwUpdateAngleControls(current.id); fwRender(false);
    if (turning) fwStartTurn();
    $('quickModelLabel').textContent = `${current.color} · ${current.name}`;
    if (announce) $('quickModelStatus').textContent = `Model preview updated: ${current.name}, ${current.color}.`;
  } else { fwResetViewer(); if (announce) $('quickModelStatus').textContent = 'Product view selected.'; }
}
const toSwitch = () => $('quickProductView').parentElement.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
function selectSize(size) {
  currentSize = size;
  all('#sizeOptions .size').forEach(el => { el.classList.toggle('active', el.dataset.size === size); el.setAttribute('aria-pressed', String(el.dataset.size === size)); });
}
// size: preselected by the fit finder. from: 'colour' or 'similar' for a pick inside the popup, which keeps the view mode
function quickView(id, size, from) {
  const keepFeature = from ? fwFeatureMode : 'product';
  if (!product(id)) return;
  current = product(id); currentSize = '';
  const keepModel = Boolean(from) && tryFitMode && fwAvailableAngles(id).length > 0;
  $('quickTitle').textContent = current.name;
  $('quickCategory').textContent = 'FITWERZ / ' + current.category;
  $('quickFabric').textContent = `${fabricName(current)} · ${current.color}`;
  $('quickDesc').textContent = current.description;
  $('quickPrice').textContent = money(current.price);
  Object.assign($('quickPhoto').firstElementChild, { src: photo(current), alt: `${current.name} · ${current.color}` });
  $('quickFit').dataset.cat = current.category;
  showDetails(current);
  $('sizeError').textContent = '';
  $('sizeOptions').innerHTML = sizes.map(s => `<button type="button" class="size" data-size="${s}" aria-pressed="false">${s}</button>`).join('');
  selectSize(size || glue.presetSize(current));
  setTryFitMode(keepModel, Boolean(from));
  if (keepFeature === 'micro') fwSelectMicro();
  if (from === 'colour' && productDialog.open) {
    $('quickColors').querySelector('.active')?.focus({ preventScroll: true });
    if ((tryFitMode || fwFeatureMode === 'micro') && phone()) toSwitch();
  } else if (from === 'similar' && productDialog.open) {
    $('quickTitle').focus({ preventScroll: true });
    productDialog.scrollTop = 0;
  } else glue.openDialog(productDialog);
  similarRow.scrollLeft = 0; similarArrows();
}
productDialog.addEventListener('close', () => { if (!productDialog.open) { tryFitMode = false; fwResetViewer(); fwDeg = 0; } });
$('sizeOptions').addEventListener('click', e => {
  const b = e.target.closest('[data-size]');
  if (b) { selectSize(b.dataset.size); $('sizeError').textContent = ''; }
});
$('addToBag').addEventListener('click', () => {
  if (!currentSize) { $('sizeError').textContent = 'Please select a size.'; return; }
  glue.addToBag(current.id, currentSize);
});
$('pinCheck').addEventListener('click', () => {
  $('pinResult').textContent = /^[1-9][0-9]{5}$/.test($('pinInput').value.trim()) ? 'Valid PIN format. Live delivery coverage and ETA will be confirmed at launch.' : 'Enter a valid six-digit Indian PIN code.';
});
$('quickTryFit').addEventListener('click', () => setTryFitMode(true));
$('quickProductView').addEventListener('click', () => setTryFitMode(false));
$('quickTryFitAction').addEventListener('click', () => { setTryFitMode(!tryFitMode); if (phone()) toSwitch(); });
$('quickFit').addEventListener('click', fwStopSpin);

/* ---------- compare ---------- */
let fwCompareIds = [], fwDifferencesOnly = false;
function fwCompareDefaultIds(id) {
  const first = product(id) || catalog.find(p => category === 'All' || p.category === category) || catalog[0];
  const second = catalog.find(p => p.category === first.category && p.id !== first.id) || catalog.find(p => p.id !== first.id);
  return [first.id, second.id];
}
function fwCompareRender() {
  if (fwCompareIds.length < 2) fwCompareIds = fwCompareDefaultIds();
  const items = fwCompareIds.map(product).filter(Boolean), n = items.length;
  $('fwCompareThird').textContent = n === 3 ? '− Remove third product' : '+ Add third product';
  $('fwDifferencesOnly').checked = fwDifferencesOnly;
  const low = Math.min(...items.map(p => p.price)), high = Math.max(...items.map(p => p.price));
  $('fwCompareMsg').textContent = high === low ? 'All selected products have the same indicative price.' : (n === 2 ? money(high - low) + ' price difference' : `${money(low)}–${money(high)} price range`);
  const fields = [['Fabric', fabricName], ['Proposed composition', () => 'Fabric details to be confirmed.'], ['Colour', p => p.color], ['Cut', p => p.cut], ['Trim & finishing', p => p.trim], ['Intended use', p => p.use], ['Proposed sizes', () => sizes.join(', ')]];
  const rendered = fields.map(([name, get]) => ({ name, values: items.map(get) })).map(row => ({ ...row, different: new Set(row.values).size > 1 })).filter(row => !fwDifferencesOnly || row.different);
  const select = (p, i) => `<label for="fwComparePick${i}">Product ${i + 1}</label><select id="fwComparePick${i}" data-fw-compare-pick="${i}" aria-label="Choose product ${i + 1}">${catalog.map(x => `<option value="${x.id}"${x.id === p.id ? ' selected' : fwCompareIds.includes(x.id) ? ' disabled' : ''}>${x.name} · ${x.color}</option>`).join('')}</select>`;
  $('fwCompareGrid').innerHTML = `<div style="--fw-cols:${n}"><div class="fw-easy-products">${items.map((p, i) => `<article class="fw-easy-product">${select(p, i)}${shot(p)}<strong class="fw-easy-name">${p.name}</strong><span class="fw-easy-price">${money(p.price)}</span><button class="fw-easy-view" type="button" data-product="${p.id}">View product</button></article>`).join('')}</div><div class="fw-easy-details">${rendered.length ? rendered.map(row => `<div class="fw-easy-row${row.different ? ' is-different' : ''}"><strong class="fw-easy-label">${row.name}</strong><div class="fw-easy-values">${row.values.map(v => `<div class="fw-easy-cell">${v}</div>`).join('')}</div></div>`).join('') : '<div class="fw-easy-empty">No other specification differences. Switch off Differences only to view all details.</div>'}</div></div>`;
}
function fwComparePick(index, id) {
  index = Number(index);
  if (!Number.isInteger(index) || index < 0 || index >= fwCompareIds.length || !product(id) || fwCompareIds.some((x, i) => i !== index && x === id)) return;
  fwCompareIds[index] = id; fwCompareRender(); $('fwComparePick' + index)?.focus({ preventScroll: true });
}
function fwCompareToggleThird() {
  if (fwCompareIds.length === 3) fwCompareIds.pop();
  else if (fwCompareIds.length === 2) { const p = catalog.find(x => !fwCompareIds.includes(x.id)); if (p) fwCompareIds.push(p.id); }
  fwCompareRender();
}
$('fwQuickCompare').addEventListener('click', () => {
  if (!current) return;
  fwCompareIds = fwCompareDefaultIds(current.id); fwDifferencesOnly = false;
  fwCompareRender(); glue.openDialog(compareDialog);
});
$('fwCompareThird').addEventListener('click', fwCompareToggleThird);
$('fwDifferencesOnly').addEventListener('change', e => { fwDifferencesOnly = e.target.checked; fwCompareRender(); });
$('fwCompareGrid').addEventListener('change', e => { const pick = e.target.closest?.('[data-fw-compare-pick]'); if (pick) fwComparePick(pick.dataset.fwComparePick, pick.value); });

setInterval(fwHomeRotate, 4500);

return {
  quickView, setCategory, showFabric,
  // after a heart changes: redraw, keeping the keyboard on the same button
  redraw() {
    const id = grid.contains(document.activeElement) ? document.activeElement.dataset.save : null;
    fwHomeDraw();
    if (id) grid.querySelector(`[data-save="${id}"]`)?.focus({ preventScroll: true });
  }
};
};
