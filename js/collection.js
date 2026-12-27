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
let fwAngle = 0, fwSpinTimer = null, fwZoomLocked = false, fwHovered = false, fwDrag = null, fwHoverSuppressed = false, fwPanX = 50, fwPanY = 50;
const fwAngleNames = ['Front', 'Right', 'Back', 'Left'];
const fwAngleDegrees = [0, 90, 180, 270];
const fwWarmCache = new Set();
const fwStage = $('fwModelStage');
function fwClamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
function fwAngleSource(id, index) {
  const view = fwAngleNames[index].toLowerCase();
  return product(id).angles.includes(view) ? `assets/img/model/${id}-${view}.webp` : undefined;
}
function fwAvailableAngles(id) { return [0, 1, 2, 3].filter(i => fwAngleSource(id, i)); }
function fwNextAngle(steps) { const angles = fwAvailableAngles(current.id), pos = angles.indexOf(fwAngle); return angles[(pos + steps % angles.length + angles.length) % angles.length]; }
function fwUpdateAngleControls(id) {
  const angles = fwAvailableAngles(id); $('fwViewAngleCount').textContent = `3D VIEW · ${angles.length} ANGLES`;
  all('[data-fw-angle]').forEach(b => { b.hidden = !angles.includes(Number(b.dataset.fwAngle)); b.parentElement.style.setProperty('--fw-angle-count', angles.length); });
}
function fwWarm(id) {
  if (fwWarmCache.has(id)) return;
  fwWarmCache.add(id);
  for (const i of fwAvailableAngles(id).slice(1)) new Image().src = fwAngleSource(id, i);
}
function fwStopSpin() {
  if (fwSpinTimer !== null) { clearInterval(fwSpinTimer); fwSpinTimer = null; }
  $('fwSpin').setAttribute('aria-pressed', 'false'); $('fwSpinLabel').textContent = 'Auto rotate';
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
  if (!current || !tryFitMode) return;
  const next = (Number(index) % 4 + 4) % 4, src = fwAngleSource(current.id, next);
  if (!src) return;
  fwAngle = next;
  const img = $('quickModelImage');
  setPicture(img, current.id, src);
  img.alt = `${fwAngleNames[next]} view of adult model wearing ${current.name} in ${current.color}`;
  $('fwModelAngle').textContent = `${fwAngleNames[next]} · ${fwAngleDegrees[next]}°`;
  all('[data-fw-angle]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.fwAngle) === next)));
  if (announce) $('quickModelStatus').textContent = `${fwAngleNames[next]} view: ${current.name}, ${current.color}.`;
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
  fwResetZoom();
  $('fwSpin').setAttribute('aria-pressed', 'true'); $('fwSpinLabel').textContent = 'Pause rotation';
  fwSpinTimer = setInterval(() => { if (!tryFitMode || !productDialog.open) { fwStopSpin(); return; } fwSetAngle(fwNextAngle(1), false); }, 1100);
}
function fwResetViewer(id) {
  fwStopSpin(); fwDrag = null; fwStage.classList.remove('fw-dragging'); fwResetZoom(); fwAngle = 0; if (id) { fwWarm(id); fwUpdateAngleControls(id); }
}
fwStage.addEventListener('pointerenter', e => {
  if (e.pointerType !== 'mouse') return;
  fwHovered = true; fwHoverSuppressed = false; fwLocatePointer(e);
  fwStopSpin(); fwApplyZoom();
});
fwStage.addEventListener('pointerleave', () => {
  if (!fwDrag) { fwHovered = false; fwHoverSuppressed = false; if (!fwZoomLocked) { fwPanX = 50; fwPanY = 50; } fwApplyZoom(); }
});
fwStage.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !tryFitMode) return;
  fwStopSpin();
  fwDrag = { id: e.pointerId, startX: e.clientX, startY: e.clientY, stepX: e.clientX, moved: false, angle: fwAngle, pan: fwZoomLocked && e.pointerType !== 'mouse' };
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
    const steps = Math.trunc((e.clientX - fwDrag.stepX) / 55);
    if (steps) { fwSetAngle(fwNextAngle(-steps), false); fwDrag.stepX += steps * 55; }
    return;
  }
  if (e.pointerType === 'mouse') { fwHovered = true; fwLocatePointer(e); fwApplyZoom(); }
});
function fwFinishDrag(e, cancelled = false) {
  if (!fwDrag || fwDrag.id !== e.pointerId) return;
  const moved = fwDrag.moved, changed = fwDrag.angle !== fwAngle, pan = fwDrag.pan; fwDrag = null;
  fwStage.classList.remove('fw-dragging');
  try { if (fwStage.hasPointerCapture(e.pointerId)) fwStage.releasePointerCapture(e.pointerId); } catch {}
  if (changed) $('quickModelStatus').textContent = fwAngleNames[fwAngle] + ' view.';
  if (!cancelled && !moved && e.pointerType !== 'mouse' && !pan) fwToggleZoom();
  else if (!cancelled && e.pointerType === 'mouse') { fwHovered = true; fwHoverSuppressed = false; fwLocatePointer(e); }
  else if (!fwZoomLocked) fwHovered = false;
  fwApplyZoom();
}
fwStage.addEventListener('pointerup', e => fwFinishDrag(e));
fwStage.addEventListener('pointercancel', e => fwFinishDrag(e, true));
fwStage.addEventListener('lostpointercapture', e => fwFinishDrag(e, true));
fwStage.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); fwSelectAngle(fwNextAngle(e.key === 'ArrowRight' ? 1 : -1)); }
  else if (e.key === '+' || e.key === '=' || e.key === '-') { e.preventDefault(); if ((e.key === '-' && fwZoomLocked) || (e.key !== '-' && !fwZoomLocked)) fwToggleZoom(); }
  else if (e.key === 'Home') { e.preventDefault(); fwSelectAngle(0); }
});
all('[data-fw-angle]').forEach(b => b.addEventListener('click', () => fwSelectAngle(Number(b.dataset.fwAngle))));
$('fwSpin').addEventListener('click', fwToggleSpin);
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
    if ($('quickModelImage').dataset.productId !== current.id) { fwResetViewer(current.id); fwSetAngle(0, false); }
    else { fwWarm(current.id); fwUpdateAngleControls(current.id); fwSetAngle(fwAngle, false); }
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
productDialog.addEventListener('close', () => { if (!productDialog.open) { tryFitMode = false; fwResetViewer(); } });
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
