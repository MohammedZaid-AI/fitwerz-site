/* Shop: collection, product popup, pack builder, size guide, fit finder, bag, saved, demo checkout and guide.
   Bag, saved items and orders stay in localStorage. The only network call is the AI fit chat (api/fit). */
(() => {
'use strict';
const { tagline, products, sizes, sizeChart, recommendedSize, colors, contact, fabrics, packRates } = window.FITWERZ;
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const byId = id => products.find(p => p.id === id);
const money = n => '₹' + n.toLocaleString('en-IN');
const img = (p, color) => `assets/img/${p.images[color || Object.keys(p.images)[0]]}.webp`;
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.5c0 4-8.8 10-8.8 10S3.2 12.5 3.2 8.5a4.6 4.6 0 0 1 8.8-1.9 4.6 4.6 0 0 1 8.8 1.9Z"/></svg>';

/* ---------- WhatsApp: every link comes from contact.whatsapp in data.js ---------- */
const waNumber = contact.whatsapp.replace(/\D/g, '');
// wa.me needs the full international number, so a bare 10-digit number is refused
const waUrl = /^[1-9]\d{10,14}$/.test(waNumber) ? `https://wa.me/${waNumber}?text=${encodeURIComponent('Hi, I want to know more about FITWERZ.')}` : '';
if (!waUrl) console.warn(`FITWERZ: WhatsApp is off. Set contact.whatsapp in js/data.js to the full number with country code, e.g. 91 then the 10 digits. Current value: "${contact.whatsapp}".`);
const waLink = (el, label) => Object.assign(el, { href: waUrl, target: '_blank', rel: 'noopener', textContent: label });
const mentionWhatsApp = (box, text) => {
  if (!waUrl || !/whats\s?app/i.test(text)) return;
  const a = waLink(document.createElement('a'), 'Chat on WhatsApp');
  a.className = 'wa-link';
  box.append(a);
};

/* ---------- storage (stored data is untrusted: validate on read) ---------- */
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem('fitwerz-' + key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem('fitwerz-' + key, JSON.stringify(value)); } catch {} };
const list = v => Array.isArray(v) ? v : [];
// a bag line is one product, or one custom pack: { pack: [{ id, color, size }], qty: 1 }
const singles = products.filter(p => p.category !== 'Packs');
const validPiece = x => x && singles.some(p => p.id === x.id) && Object.hasOwn(byId(x.id).images, x.color) && sizes.includes(x.size);
const validLine = x => x && Number.isInteger(x.qty) && x.qty > 0 && (x.pack
  ? Array.isArray(x.pack) && Object.hasOwn(packRates, x.pack.length) && x.pack.every(validPiece)
  : byId(x.id) && byId(x.id).images[x.color] && typeof x.size === 'string');
let bag = list(read('bag', [])).filter(validLine);
let saved = list(read('saved', [])).filter(byId);
let orders = list(read('orders', [])).filter(o => o && Array.isArray(o.items) && o.items.every(validLine) && Number.isFinite(o.total));
let profile = read('profile', null);
if (!profile || typeof profile.category !== 'string' || !Number.isFinite(profile.measure)) profile = null;
// last recommendation, from the chat or the quick form. v2: sizes saved from the old chart are ignored
let match = read('match-v2', null);
if (!match || !byId(match.id) || !sizes.includes(match.size)) match = null;
const saveMatch = (id, size) => { match = size ? { id, size } : null; write('match-v2', match); };

/* ---------- small UI helpers ---------- */
let toastTimer;
function toast(message) {
  const t = $('#toast');
  // a modal dialog paints above the page, so the toast has to live inside it
  ($('dialog[open]') || document.body).append(t);
  t.textContent = message;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

let returnTo = null;
function openDialog(d) {
  const open = $('dialog[open]');
  if (!open) returnTo = document.activeElement;
  if (open && open !== d) open.close();
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
$$('dialog').forEach(d => {
  d.addEventListener('close', () => {
    if ($('dialog[open]')) return;
    document.body.append($('#toast'));
    if (returnTo && returnTo.isConnected) returnTo.focus({ preventScroll: true });
  });
  // click on the backdrop closes
  let downOutside = false;
  const outside = e => { const r = d.getBoundingClientRect(); return e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom); };
  d.addEventListener('pointerdown', e => { downOutside = outside(e); });
  d.addEventListener('click', e => { if (downOutside && outside(e)) d.close(); });
});
const closeAll = () => $$('dialog[open]').forEach(d => d.close());
function scrollToId(id) {
  const el = document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
}
function updateCounts() {
  const set = (el, n) => { el.textContent = n; el.hidden = !n; };
  set($('#bag-count'), bag.reduce((s, x) => s + x.qty, 0));
  set($('#saved-count'), saved.length);
}

/* ---------- collection (cards are built once, then filtered, reordered and recoloured) ---------- */
const grid = $('#grid');
let category = 'All';
let fabric = null; // set by the dropdown and the fabric section; combines with the tabs, search and sort
let colour = null; // colour dropdown: matching cards stay on that colour
let picked = null; // category chosen from the category cards: shown in the chip

// model photos in assets/img/hover/, named after the product photo they match. No file, no hover swap
const HOVER = new Set(['sig-black', 'sig-navy']);
const canHover = matchMedia('(any-hover: hover) and (any-pointer: fine)').matches;
const dot = c => `<i style="background:${colors[c]}"></i>`;

const cards = new Map(products.map(p => {
  const el = document.createElement('article'), names = Object.keys(p.images);
  el.className = 'card';
  el.innerHTML = `<div class="card-in">
    <div class="card-media">
      <button class="card-view" data-product="${p.id}"><img class="card-photo" loading="lazy" width="880" height="880" alt="">${canHover ? '<img class="card-model" loading="lazy" width="553" height="940" alt="" aria-hidden="true" hidden>' : ''}</button>
      <button class="heart" data-save="${p.id}">${HEART}</button>
    </div>
    <h3><button data-product="${p.id}">${p.name}</button></h3>
    <p class="card-meta"></p>
    <div class="card-row"><span class="price">${money(p.price)}</span>
      ${names.length > 1 ? `<div class="card-colours" role="group" aria-label="Available colours">${names.map(c =>
        `<button type="button" class="card-swatch" data-swatch="${c}" data-id="${p.id}" title="${c}" aria-label="Show ${p.name} in ${c}">${dot(c)}</button>`).join('')}<span class="card-colour-name"></span></div>` : ''}
      <span class="card-colour"></span>
    </div>
    <button class="quick" data-product="${p.id}">Quick view&nbsp;&middot; select&nbsp;size</button>
  </div>`;
  grid.append(el);
  setColour(el, p, names[0]);
  return [p.id, el];
}));

// the colours a card may show: all of its own, or just the filtered one
function choices(p) {
  const names = Object.keys(p.images);
  return colour ? names.filter(c => c === colour) : names;
}
function setColour(el, p, c) {
  el.dataset.color = c;
  const photo = $('.card-photo', el), model = $('.card-model', el), name = $('.card-colour-name', el);
  photo.src = img(p, c);
  photo.alt = `${p.name} in ${c}`;
  if (model) {
    model.hidden = !HOVER.has(p.images[c]);
    if (model.hidden) model.removeAttribute('src'); else model.src = `assets/img/hover/${p.images[c]}.webp`;
  }
  $('.card-meta', el).textContent = `${p.material} · ${c}`;
  $('.card-colour', el).innerHTML = dot(c) + c;
  if (name) name.textContent = c;
  $$('.card-swatch', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.swatch === c));
  $$('[data-product]', el).forEach(b => { b.dataset.color = c; });
  $('.card-view', el).setAttribute('aria-label', `View ${p.name} in ${c}`);
  $('.quick', el).setAttribute('aria-label', `Quick view ${p.name} in ${c}`);
}
// swaps once the new photo is ready, so the panel never flashes empty; a newer request wins
async function showCardColour(id, c) {
  const el = cards.get(id), p = byId(id), turn = el.turn = (el.turn || 0) + 1;
  const next = new Image();
  next.src = img(p, c);
  try { await next.decode(); } catch {}
  if (turn !== el.turn || !choices(p).includes(c)) return;
  setColour(el, p, c);
  const photo = $('.card-photo', el);
  photo.classList.remove('fade');
  void photo.offsetWidth; // restart the fade
  photo.classList.add('fade');
}

/* colours cycle by themselves. Not under the mouse, a popup, a hidden tab or keyboard focus, and not right after a click */
const autoButton = $('#auto-colour');
let autoPaused = matchMedia('(prefers-reduced-motion: reduce)').matches;
let hovered = false, holdUntil = 0;
const hold = () => { holdUntil = Date.now() + 10000; };
function paintAuto() {
  autoButton.setAttribute('aria-label', `${autoPaused ? 'Resume' : 'Pause'} automatic colour cycling`);
  $('span', autoButton).textContent = autoPaused ? 'Play colours' : 'Pause colours';
  $('path', autoButton).setAttribute('d', autoPaused ? 'm8 5 12 7-12 7z' : 'M9 5v14M15 5v14');
}
autoButton.addEventListener('click', () => { autoPaused = !autoPaused; paintAuto(); });
grid.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') hovered = true; });
grid.addEventListener('pointerleave', () => { hovered = false; });
grid.addEventListener('pointerdown', hold);
paintAuto();
setInterval(() => {
  if (autoPaused || hovered || Date.now() < holdUntil || document.hidden || $('dialog[open]') || $(':focus-visible', grid)) return;
  cards.forEach((el, id) => {
    const list = choices(byId(id));
    if (!el.hidden && list.length > 1) showCardColour(id, list[(list.indexOf(el.dataset.color) + 1) % list.length]);
  });
}, 4500);

function syncHearts() {
  cards.forEach((el, id) => {
    const on = saved.includes(id), b = $('.heart', el);
    b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', (on ? 'Remove saved ' : 'Save ') + byId(id).name);
  });
}
const synonyms = { boxer: 'trunk', boxers: 'trunk', banian: 'vest', banyan: 'vest', singlet: 'vest', underpants: 'brief', gift: 'gift', gym: 'daily' };
function matches(p, query) {
  const words = [p.name, p.category, p.material, p.description, ...Object.keys(p.images), ...p.features].join(' ').toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every(t => words.includes(synonyms[t] || t));
}
function applyFilters() {
  const query = $('#search').value.trim(), sort = $('#sort').value;
  const order = [...products];
  if (sort === 'low') order.sort((a, b) => a.price - b.price);
  if (sort === 'high') order.sort((a, b) => b.price - a.price);
  const shown = [];
  order.forEach(p => {
    const el = cards.get(p.id), list = choices(p);
    const show = (category === 'All' || category === p.category) && (!fabric || p.fabric.includes(fabric)) && list.length > 0 && matches(p, query);
    el.hidden = !show;
    grid.append(el);
    if (!show) return;
    shown.push(p);
    if (colour) { el.turn = (el.turn || 0) + 1; setColour(el, p, colour); }
    const group = $('.card-colours', el);
    if (group) group.hidden = list.length < 2;
    $('.card-colour', el).hidden = list.length > 1;
  });
  title.textContent = category === 'All' ? 'The FITWERZ collection' : category;
  $$('.tab').forEach(t => t.setAttribute('aria-pressed', t.dataset.category === category));
  $('#fabric-filter').value = fabric || '';
  $('#colour-filter').value = colour || '';
  autoButton.hidden = !shown.some(p => choices(p).length > 1);
  $('#empty').hidden = shown.length > 0;
  $('#result-info').textContent = `${shown.length} proposed ${shown.length === 1 ? 'product' : 'products'}`;
  const chip = fabric ? fabrics[fabric] : picked === category ? picked : '';
  $('#fabric-chip').hidden = !chip;
  $('#fabric-chip b').textContent = chip;
}
// a tab keeps the search and dropdowns; a category link from elsewhere starts afresh
function setCategory(value, fromTab) {
  category = value;
  picked = null;
  if (!fromTab) { fabric = null; colour = null; $('#search').value = ''; }
  applyFilters();
}

/* ---------- filters chosen outside the collection (fabric and category cards) ---------- */
const title = $('#collection-title');
title.tabIndex = -1;
const toTitle = () => { scrollToId('collection-title'); title.focus({ preventScroll: true }); };
let flashTimer;
// outline the matches once the heading has arrived, so it is not over before the shopper sees it
function flash() {
  clearTimeout(flashTimer);
  $$('.flash', grid).forEach(el => el.classList.remove('flash'));
  const shown = $$('.card:not([hidden]) .card-in', grid), started = Date.now();
  const wait = () => {
    const arrived = Math.abs(title.getBoundingClientRect().top - parseFloat(getComputedStyle(title).scrollMarginTop)) < 4;
    if (!arrived && Date.now() - started < 1500) { flashTimer = setTimeout(wait, 80); return; }
    shown.forEach(el => el.classList.add('flash'));
    flashTimer = setTimeout(() => shown.forEach(el => el.classList.remove('flash')), 2200);
  };
  wait();
}
function showOnly(cat, key) {
  category = cat;
  fabric = key;
  colour = null;
  picked = cat === 'All' ? null : cat;
  $('#search').value = '';
  applyFilters();
  toTitle();
  flash();
}

/* ---------- product popup ---------- */
const chips = (name, values, checked, extra = () => '') => `<div class="chips">${values.map(v =>
  `<label class="chip"><input type="radio" name="${name}" value="${v}"${v === checked ? ' checked' : ''}><span>${extra(v)}${v}</span></label>`).join('')}</div>`;

function openProduct(id, size, vest, colour) {
  const p = byId(id);
  if (!p) return;
  const names = Object.keys(p.images);
  const preset = size || (match && match.id === id ? match.size : profile && profile.category === p.category ? profile.size : '');
  const isSet = p.id === 'pack';
  const color = names.includes(colour) ? colour : names[0];
  names.forEach(c => { new Image().src = img(p, c); }); // so a colour change is instant
  const d = $('#product-dialog');
  $('.body', d).innerHTML = `<div class="detail">
    <div class="detail-image"><img src="${img(p, color)}" alt="${p.name} in ${color}"></div>
    <form id="product-form" data-id="${p.id}" novalidate>
      <p class="kicker">${p.category} &middot; concept</p>
      <h2>${p.name}</h2>
      <p class="muted">${p.description}</p>
      <div class="price">${money(p.price)}</div>
      ${names.length > 1 ? `<fieldset><legend>Colour</legend>${chips('color', names, color, c => `<i class="swatch" style="background:${colors[c]}"></i>`)}</fieldset>`
        : `<input type="hidden" name="color" value="${color}">`}
      <fieldset><legend>${isSet ? 'Brief waist size' : 'Size'}</legend>${chips('size', sizes, preset)}</fieldset>
      ${isSet ? `<fieldset><legend>Vest chest size</legend>${chips('vest', sizes, vest || '')}</fieldset>` : ''}
      <button type="button" class="text-btn" data-act="size-guide" data-cat="${p.category}">Not sure of your size? Find my fit</button>
      <p class="form-error" role="alert"></p>
      <button class="btn primary full">Add to bag &middot; ${money(p.price)}</button>
      <ul class="features">${p.features.map(f => `<li>${f}</li>`).join('')}<li>Indicative specifications, not verified product claims.</li></ul>
    </form></div>`;
  openDialog(d);
}
let swaps = 0;
async function showColour(p, color) {
  const box = $('#product-dialog .detail-image'), turn = ++swaps;
  const next = new Image();
  next.src = img(p, color);
  next.alt = `${p.name} in ${color}`;
  try { await next.decode(); } catch {}
  if (turn !== swaps || !box.isConnected) return; // a newer colour was tapped
  const old = [...box.children];
  old.forEach(el => { el.className = 'out'; });
  next.className = 'swap';
  box.append(next);
  setTimeout(() => old.forEach(el => el.remove()), 300);
}
function addToBag(form) {
  const p = byId(form.dataset.id), data = new FormData(form);
  const size = data.get('size'), vest = data.get('vest'), color = data.get('color');
  if (!size || (p.id === 'pack' && !vest)) {
    $('.form-error', form).textContent = p.id === 'pack' ? 'Please choose both sizes.' : 'Please choose a size.';
    return;
  }
  const label = p.id === 'pack' ? `${size} / vest ${vest}` : size;
  const line = bag.find(x => x.id === p.id && x.size === label && x.color === color);
  if (line) line.qty++; else bag.push({ id: p.id, size: label, color, qty: 1 });
  write('bag', bag);
  updateCounts();
  openBag();
  toast(`Added ${p.name} to your bag`);
}

/* ---------- bag and saved drawer ---------- */
const drawer = $('#drawer');
function drawDrawer(title, html) {
  const focusKey = drawer.contains(document.activeElement) ? document.activeElement.dataset.key : null;
  $('#drawer-title').textContent = title;
  $('.body', drawer).innerHTML = html;
  if (focusKey) ($(`[data-key="${focusKey}"]`, drawer) || $('.close', drawer)).focus();
}
const emptyState = text => `<div class="empty"><p>${text}</p><button class="btn primary" data-act="shop">Explore collection</button></div>`;
const packMath = items => {
  const base = items.reduce((s, x) => s + byId(x.id).price, 0), save = Math.round(base * packRates[items.length] / 100);
  return { base, save, total: base - save };
};
const lineMath = x => x.pack ? packMath(x.pack) : { base: byId(x.id).price * x.qty, save: 0, total: byId(x.id).price * x.qty };
const bagMath = () => bag.map(lineMath).reduce((a, b) => ({ base: a.base + b.base, save: a.save + b.save, total: a.total + b.total }), { base: 0, save: 0, total: 0 });
function packRow(x, i) {
  const n = x.pack.length, m = packMath(x.pack);
  return `<div class="row-item"><span class="pack-badge" aria-hidden="true">${n}-piece<br>pack</span>
    <div><h3>${n}-piece essentials pack</h3><p>${x.pack.map(y => `${byId(y.id).name}: ${esc(y.color)}, ${esc(y.size)}`).join('<br>')}</p>
      <p><b>Proposed ${packRates[n]}% saving: &minus;${money(m.save)}</b></p>
      <button class="link" data-remove="${i}" data-key="r${i}" aria-label="Remove ${n}-piece pack">Remove</button></div>
    <b>${money(m.total)}</b></div>`;
}
function renderBag() {
  const sum = bagMath();
  drawDrawer('Your bag', !bag.length ? emptyState('Your bag is empty.') :
    bag.map((x, i) => { if (x.pack) return packRow(x, i); const p = byId(x.id); return `<div class="row-item">
      <img src="${img(p, x.color)}" alt="">
      <div><h3>${p.name}</h3><p>${esc(x.color)} &middot; ${esc(x.size)}</p>
        <div class="qty"><button data-qty="${i}" data-delta="-1" data-key="m${i}" aria-label="Decrease quantity of ${p.name}">&minus;</button><span>${x.qty}</span><button data-qty="${i}" data-delta="1" data-key="p${i}" aria-label="Increase quantity of ${p.name}">+</button></div>
        <button class="link" data-remove="${i}" data-key="r${i}">Remove</button></div>
      <b>${money(p.price * x.qty)}</b></div>`; }).join('') +
    `<div class="tally" style="margin-top:18px"><span>Items before savings</span><span>${money(sum.base)}</span></div>
     <div class="tally"><span>Pack savings</span><span>&minus;${money(sum.save)}</span></div>
     <div class="subtotal" style="margin-top:8px"><span>Indicative total</span><span>${money(sum.total)}</span></div>
     <p class="fine">Demo only. No payment is taken.</p>
     <button class="btn primary full" data-act="checkout">Continue to demo checkout</button>
     <button class="btn outline full" data-act="shop">Continue shopping</button>`);
}
function openBag() { renderBag(); openDialog(drawer); }
function renderSaved() {
  drawDrawer('Saved essentials', !saved.length ? emptyState('Tap a heart on any product to save it here.') :
    saved.map(id => { const p = byId(id); return `<div class="row-item">
      <img src="${img(p)}" alt="">
      <div><h3>${p.name}</h3><p>${money(p.price)}</p><button class="link" data-product="${p.id}" data-key="v${p.id}">View product</button></div>
      <button class="link" data-save="${p.id}" data-key="s${p.id}" aria-label="Remove ${p.name} from saved">Remove</button></div>`; }).join(''));
}
function toggleSaved(id) {
  const had = saved.includes(id);
  saved = had ? saved.filter(x => x !== id) : [...saved, id];
  write('saved', saved);
  syncHearts();
  updateCounts();
  if (drawer.open) renderSaved();
  toast(had ? 'Removed from saved' : 'Saved to your essentials');
}

/* ---------- demo checkout, orders, privacy ---------- */
const info = $('#info-dialog');
function showInfo(html, label = 'Checkout and information') {
  info.setAttribute('aria-label', label);
  $('.body', info).innerHTML = html;
  openDialog(info);
  const h = $('h2', info); h.tabIndex = -1; h.focus();
}
function openCheckout() {
  if (!bag.length) return openBag();
  showInfo(`<p class="kicker">Demo checkout</p><h2>No payment is taken.</h2>
    <p class="muted">Try the checkout without paying or giving any personal details. No real order, charge or shipment is created.</p>
    <div class="result"><div class="subtotal" style="margin:0"><span>${bag.reduce((s, x) => s + x.qty, 0)} item(s)</span><span>${money(bagMath().total)}</span></div></div>
    <form id="checkout-form"><div class="field"><label>Delivery region (proposed)<select name="region"><option>Kerala</option><option>Other India</option></select></label></div>
    <button class="btn primary full">Place demo order</button></form>`);
}
function placeOrder(form) {
  if (!bag.length) return;
  const order = { id: 'DEMO-' + Date.now().toString(36).slice(-6).toUpperCase(), date: new Date().toLocaleDateString('en-IN'), region: new FormData(form).get('region'), items: bag, total: bagMath().total };
  orders.unshift(order);
  bag = [];
  write('orders', orders); write('bag', bag);
  updateCounts();
  showInfo(`<p class="kicker">Demo complete</p><h2>You are all set.</h2><div class="result"><h3>${order.id}</h3><p>Your demo order is saved in this browser.</p></div>
    <p class="muted">No payment was taken. Nothing will be shipped.</p>
    <div class="step-actions"><button class="btn primary" data-act="orders">View demo orders</button><button class="btn outline" data-act="shop">Continue shopping</button></div>`);
}
function openOrders() {
  showInfo('<h2>Demo orders</h2>' + (orders.length ? orders.map(o => `<div class="order"><b>${esc(o.id)}</b><p>${esc(o.date)} &middot; ${esc(o.region)} &middot; Demo</p>
    ${o.items.map(x => x.pack ? `<p>${x.pack.length}-piece pack: ${x.pack.map(y => `${byId(y.id).name} (${esc(y.color)}, ${esc(y.size)})`).join(', ')}</p>` : `<p>${x.qty} &times; ${byId(x.id).name}: ${esc(x.color)}, ${esc(x.size)}</p>`).join('')}<b>${money(o.total)}</b></div>`).join('')
    : '<p class="muted">No demo orders yet.</p>'));
}
/* ---------- support popups ---------- */
const faq = (question, answer, open, extra = '') => `<details${open ? ' open' : ''}><summary>${question}</summary><p>${answer}</p>${extra}</details>`;
const care = {
  track: () => ['Track an order', `<p class="muted">Enter a FITWERZ order reference to see the tracking workflow preview. There are no live orders in this concept storefront.</p>
    <form id="track-form" novalidate><label for="track-ref">Order reference</label><input id="track-ref" placeholder="e.g. FW-1001" autocomplete="off" maxlength="40">
      <button class="btn primary full">Check tracking</button></form>
    <p class="notice" id="track-result" role="status"></p>
    ${orders.length ? '<button type="button" class="text-btn" data-act="orders">View demo orders</button>' : ''}`],
  returns: () => ['Returns & exchanges', `<p class="muted">FITWERZ is preparing its returns and exchange process.</p><div class="acc">
    ${faq('Innerwear return eligibility', 'Final product hygiene, packaging and eligibility rules will be published before sales begin.', true)}
    ${faq('Size exchanges', 'Use the fit guide as a starting point. Final exchange terms and any charges are pending.')}
    ${faq('How to request assistance', 'A customer service and order management integration will be required for actual requests. No requests are submitted in this preview.')}</div>`],
  faq: () => ['FAQs & garment care', `<p class="muted">Helpful information for the proposed FITWERZ menswear collection.</p><div class="acc">
    ${faq('Can I place an order?', 'You can place a demo order to try the checkout. It is saved in this browser only. No payment is taken and nothing is shipped: payments, stock and dispatch are not connected.', true)}
    ${faq('How do I find my size?', 'Use the fit finder with your waist or chest measurement. Final size charts will be confirmed with the supplier.', false, '<button type="button" class="btn outline" data-act="size-guide" aria-haspopup="dialog">Open fit finder</button>')}
    ${faq('How do value packs work?', 'Choose two, three or four pieces and a size for each. The displayed savings are illustrative, not a live offer.')}
    ${faq('How should I care for my innerwear?', 'Wash with similar colours and follow the garment care label once the products launch.')}
    ${faq('Can I share FITWERZ with a friend?', 'Share the brand website. Referral rewards are not yet configured.', false, '<button type="button" class="btn outline" data-act="copy-link">Copy brand link</button>')}</div>`]
};
function openCare(kind) {
  const [heading, html] = care[kind]();
  showInfo(`<div class="care"><h2>${heading}</h2>${html}</div>`, heading);
}
function checkTrack() {
  const ref = $('#track-ref').value.trim().toUpperCase();
  const order = orders.find(o => String(o.id).toUpperCase() === ref);
  $('#track-result').textContent = !ref ? 'Enter an order reference to continue.'
    : order ? `${order.id} is a demo order saved in this browser, placed on ${order.date}. It is not a real order: nothing was charged and nothing will be shipped.`
    : 'Tracking integration is not active. No order status is available for this preview.';
}
async function copyLink() {
  try { await navigator.clipboard.writeText(contact.website); toast('FITWERZ website link copied'); }
  catch { toast(`Copy this link: ${contact.website}`); }
}

function openPrivacy() {
  showInfo(`<h2>Privacy and demo data</h2><p class="muted">This is not a live shop. The bag, saved products, quick form answers and demo orders are kept in this browser only. The shopping guide follows simple rules on this page and sends nothing anywhere.</p>
    <p class="muted">The fit finder chat is different: what you type there is sent to an AI service to write the reply. This site does not store it. The quick form sends nothing.</p>
    <button class="btn outline" data-act="clear">Clear all demo data</button>`);
}
function clearData() {
  bag = []; saved = []; orders = []; profile = null; match = null;
  write('bag', bag); write('saved', saved); write('orders', orders); write('profile', null); write('match-v2', null);
  updateCounts(); syncHearts(); setCategory('All');
  info.close();
  toast('Demo data cleared');
}

/* ---------- pack builder ---------- */
const packDialog = $('#pack-dialog'), packForm = $('#pack-form');
let packDraft = [], packCount = 3; // the draft is kept while the page is open
const newPiece = i => { const p = singles[i % singles.length]; return { id: p.id, color: Object.keys(p.images)[0], size: '' }; };
function setPackCount(n) {
  packCount = Object.hasOwn(packRates, n) ? n : 3;
  packDraft = Array.from({ length: packCount }, (_, i) => packDraft[i] || newPiece(i));
  packForm.elements.count.value = packCount;
  const option = (value, label, chosen) => `<option value="${value}"${value === chosen ? ' selected' : ''}>${label}</option>`;
  $('#pack-rows').innerHTML = packDraft.map((x, i) => `<div class="pack-row"><b aria-hidden="true">${i + 1}</b>
    <select data-piece="${i}" aria-label="Product ${i + 1}">${singles.flatMap(p => Object.keys(p.images).map(c => option(`${p.id}|${c}`, `${p.name}, ${c} · ${money(p.price)}`, `${x.id}|${x.color}`))).join('')}</select>
    <select data-fit="${i}" aria-label="Size for item ${i + 1}">${option('', 'Size', x.size)}${sizes.map(s => option(s, s, x.size)).join('')}</select><small></small></div>`).join('');
  drawPackPrice();
}
function drawPackPrice() {
  const m = packMath(packDraft);
  $$('.pack-row small', packForm).forEach((el, i) => { el.textContent = `${packDraft[i].color} · ${money(byId(packDraft[i].id).price)}`; });
  $('#pack-base').textContent = money(m.base);
  $('#pack-save').textContent = '−' + money(m.save);
  $('#pack-price').textContent = money(m.total);
  $('.form-error', packForm).textContent = '';
}
function changePack(el) {
  if (el.name === 'count') return setPackCount(+el.value);
  if (el.dataset.piece) { const [id, color] = el.value.split('|'); Object.assign(packDraft[el.dataset.piece], { id, color }); }
  if (el.dataset.fit) packDraft[el.dataset.fit].size = el.value;
  drawPackPrice();
}
function openPack(n) { setPackCount(n); openDialog(packDialog); }
function addPack() {
  if (!packDraft.every(validPiece)) { $('.form-error', packForm).textContent = 'Select a size for every item in your pack.'; return; }
  bag.push({ pack: packDraft.map(x => ({ ...x })), qty: 1 });
  packDraft = [];
  write('bag', bag);
  updateCounts();
  openBag();
  toast(`${packCount}-piece pack added to bag`);
}

/* ---------- size guide popup: inches only, nothing is stored or sent ---------- */
const sizeDialog = $('#size-dialog'), sizeForm = $('#size-form');
function updateSizeLabel() {
  const vest = sizeForm.type.value === 'chest';
  $('#size-label').textContent = `${vest ? 'Chest' : 'Waist'} measurement (inches)`;
  sizeForm.measure.placeholder = vest ? 'e.g. 39' : 'e.g. 32';
  $('#size-result').textContent = '';
}
function openSizeGuide(el) {
  sizeForm.reset();
  sizeForm.type.value = el.dataset.cat === 'Vests' ? 'chest' : 'waist';
  updateSizeLabel();
  // opened from the product popup it stacks on top, so the chosen colour and size are kept.
  // A link in the phone menu is hidden once the menu closes, so focus goes back to the menu button
  if (!$('dialog[open]')) returnTo = el.closest('#main-nav') && nav.classList.contains('open') ? menuBtn : el;
  sizeDialog.showModal();
}
function showSize() {
  const size = recommendedSize(sizeForm.type.value, Number(sizeForm.measure.value));
  $('#size-result').textContent = size
    ? `Suggested preview size: ${size}. Confirm with the final FITWERZ garment size chart before purchase.`
    : 'Please enter a measurement within the proposed size range (waist 28 to 42 in or chest 34 to 48 in).';
}

/* ---------- fit finder ---------- */
const fitDialog = $('#fit-dialog');
let fit;
function computeSize(a) {
  const inches = a.unit === 'cm' ? a.measure / 2.54 : a.measure;
  return recommendedSize(a.category === 'Vests' ? 'chest' : 'waist', inches);
}
function recommend(a) {
  if (a.category === 'Packs') return byId(a.routine === 'Gift' ? 'pack' : 'trio');
  if (a.category === 'Vests') return byId('vest');
  if (a.category === 'Briefs') return byId('brief');
  return byId(a.fabric === fabrics.micromodal ? 'modal' : 'trunk');
}
const options = (name, rows) => `<div class="choice-grid">${rows.map(([v, sub]) =>
  `<label class="chip"><input type="radio" name="${name}" value="${v}"${fit[name] === v ? ' checked' : ''}><span>${v}<small>${sub}</small></span></label>`).join('')}</div>`;

function openForm(cat, note = '', messages = []) {
  stopChat();
  const base = profile || { category: 'Trunks', measure: 32, unit: 'in', fabric: fabrics.polyamide, routine: 'Everyday' };
  fit = { ...base, category: ['Trunks', 'Briefs', 'Vests', 'Packs'].includes(cat) ? cat : base.category, step: 0, note };
  if (!fit.fabric) fit.fabric = fabrics.polyamide; // profiles saved before the fabric question
  // carry over a measurement already typed in the chat
  const typed = messages.filter(m => m.role === 'user').map(m => m.content).join(' ').match(/(\d{2,3}(?:\.\d+)?)\s*(cm)?/i);
  if (typed) { fit.measure = +typed[1]; fit.unit = typed[2] ? 'cm' : 'in'; }
  renderFit();
}
function renderFit() {
  const chest = fit.category === 'Vests';
  const cut = sizeChart[chest ? 'chest' : 'waist'], low = cut[0][0], high = cut.at(-1)[1];
  const bar = `${fit.note && !fit.step ? `<p class="notice ai-note" role="status">${fit.note}</p>` : ''}<p class="kicker">Fit finder</p><div class="steps" role="img" aria-label="Step ${fit.step + 1} of 4">${[0, 1, 2, 3].map(i => `<i class="${i <= fit.step ? 'done' : ''}"></i>`).join('')}</div>`;
  const nav = next => `<p class="form-error" role="alert"></p><div class="step-actions">${fit.step ? '<button type="button" class="btn outline" data-act="fit-back">Back</button>' : '<span></span>'}<button class="btn primary">${next}</button></div>`;
  let html;
  if (fit.step === 0) html = `<h2>What are you looking for?</h2>${options('category', [['Trunks', 'Short leg coverage'], ['Briefs', 'Classic coverage'], ['Vests', 'Under-shirt layer'], ['Packs', 'Multi-piece sets']])}${nav('Continue')}`;
  if (fit.step === 1) html = `<h2>Your ${chest ? 'chest' : 'waist'} measurement?</h2>
    <p class="muted">Run a soft tape around your ${chest ? 'fullest chest' : 'natural waist'}, without pulling tight.</p>
    <div class="field"><label>Measurement<input name="measure" type="number" inputmode="decimal" step="0.1" value="${fit.measure}"></label>
    <label>Unit<select name="unit"><option value="in"${fit.unit === 'in' ? ' selected' : ''}>Inches</option><option value="cm"${fit.unit === 'cm' ? ' selected' : ''}>Centimetres</option></select></label></div>
    <div class="notice">Proposed range: ${low} to ${high} in (${Math.ceil(low * 2.54)} to ${Math.floor(high * 2.54)} cm). Final supplier chart pending.</div>${nav('Continue')}`;
  if (fit.step === 2) html = `<h2>Almost there</h2>${fit.category !== 'Trunks' ? '' : `<fieldset><legend>Fabric</legend>${options('fabric', [[fabrics.polyamide, 'Signature trunk'], [fabrics.micromodal, 'Airsoft trunk']])}</fieldset>`}
    <fieldset><legend>Routine</legend>${options('routine', [['Everyday', 'Work and home'], ['Active', 'Walking and moving'], ['Gift', 'For someone else']])}</fieldset>${nav('Reveal my match')}`;
  if (fit.step === 3) {
    const size = computeSize(fit), p = recommend(fit);
    profile = { category: fit.category, measure: fit.measure, unit: fit.unit, fabric: fit.fabric, routine: fit.routine, size };
    write('profile', profile);
    saveMatch(p.id, size);
    html = `<h2>Your match</h2><div class="result">${size ? `<span class="muted">Suggested ${chest ? 'chest' : 'waist'} size</span><div class="big-size">${size}</div>` : '<h3>Outside the proposed size range</h3>'}
      <p>Based on ${fit.measure} ${fit.unit}, ${fit.category === 'Trunks' ? `${fit.fabric}, ` : ''}${fit.routine.toLowerCase()} routine.</p></div>
      <div class="row-item"><img src="${img(p)}" alt=""><div><h3>${p.name}</h3><p>${p.material}</p></div><b>${money(p.price)}</b></div>
      <div class="notice">Indicative sizing only. Check the final size chart before buying.</div>
      <div class="step-actions"><button type="button" class="btn outline" data-act="fit-restart">Start again</button><button type="button" class="btn primary" data-product="${p.id}" data-size="${size || ''}">View my match</button></div>`;
  }
  $('.body', fitDialog).innerHTML = `<form id="fit-form" novalidate>${bar}${html}</form>`;
  const h = $('h2', fitDialog); h.tabIndex = -1; h.focus();
}
function readFit(form) {
  const data = new FormData(form);
  for (const key of ['category', 'fabric', 'routine', 'unit']) if (data.has(key)) fit[key] = data.get(key);
  if (data.has('measure')) fit.measure = Number(data.get('measure'));
}
function nextFit(form) {
  readFit(form);
  if (fit.step === 1 && !(fit.measure > 0 && fit.measure <= 200)) { $('.form-error', form).textContent = 'Please enter a valid measurement.'; return; }
  fit.step++;
  renderFit();
}

/* ---------- AI fit chat: the default finder. The quick form above is the fallback. ---------- */
const AI_MAX = 16; // messages per chat; api/fit.js enforces the same
const NO_AI = 'The chat assistant is not available right now, so here is the quick fit finder.';
const AI_BUSY = 'The chat assistant is busy right now, so here is the quick fit finder.';
const AI_SLOW = 'The chat assistant took too long to reply, so here is the quick fit finder.';
let ai = null;
const stopChat = () => { if (ai) ai.abort.abort(); ai = null; };
fitDialog.addEventListener('close', () => { if (!fitDialog.open) stopChat(); });

function openFit(cat) {
  openDialog(fitDialog);
  if (!navigator.onLine) return openForm(cat, NO_AI);
  startChat(['Trunks', 'Briefs', 'Vests', 'Packs'].includes(cat) ? cat : '');
}
function startChat(cat) {
  stopChat();
  ai = { cat, messages: [], busy: false, abort: new AbortController() };
  $('.body', fitDialog).innerHTML = `<div class="ai">
    <p class="kicker">Fit finder</p><h2>Let's find your fit</h2>
    <p class="fine">Your answers go to an AI service. Please don't type personal details.</p>
    <div class="ai-log" id="ai-log" role="log" aria-live="polite"></div>
    <div class="ai-quick" id="ai-quick"></div>
    <form id="ai-form"><input id="ai-input" aria-label="Your answer" placeholder="Type your answer" maxlength="300" autocomplete="off"><button aria-label="Send">&#8593;</button></form>
    <div class="ai-foot"><button type="button" class="text-btn" data-act="fit-form">Use the quick form</button><button type="button" class="text-btn" data-act="fit-again">Start again</button></div>
  </div>`;
  say('bot', cat ? `Hi. Let's size your ${cat.toLowerCase()}. What is your ${cat === 'Vests' ? 'chest' : 'waist'} measurement, in inches or cm?` : 'Hi. What are you shopping for?');
  quickReplies(cat ? [] : ['Trunks', 'Briefs', 'A vest', 'A pack']);
  const h = $('h2', fitDialog); h.tabIndex = -1; h.focus();
}
function say(who, text) {
  const el = document.createElement('div');
  el.className = 'bubble ' + who;
  el.textContent = text; // model text is never treated as HTML
  if (who === 'bot') mentionWhatsApp(el, text);
  const log = $('#ai-log');
  log.append(el);
  log.scrollTop = log.scrollHeight;
  return el;
}
function quickReplies(list) {
  $('#ai-quick').replaceChildren(...list.map(text => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = text; b.dataset.say = text;
    return b;
  }));
}
function showMatch(r) {
  const p = byId(r.product_id);
  if (!p || !sizes.includes(r.size)) return;
  saveMatch(p.id, r.size);
  const el = document.createElement('div');
  el.className = 'ai-match';
  el.innerHTML = `<div class="row-item"><img src="${img(p)}" alt=""><div><h3>${p.name}</h3><p>${money(p.price)}</p></div><b class="ai-size">${r.size}</b></div>
    <p class="ai-reason"></p>
    <button type="button" class="btn primary full" data-product="${p.id}" data-size="${r.size}" data-vest="${esc(r.vest_size || '')}">Show me this product</button>
    <p class="fine">Indicative sizing only. The final size chart is pending.</p>`;
  $('.ai-reason', el).textContent = (r.between_sizes ? 'You are between two sizes. ' : '') + (p.id === 'pack' ? `Brief ${r.size}, vest ${r.vest_size}. ` : '') + (r.reason || '');
  mentionWhatsApp(el, r.reason || '');
  $('#ai-log').append(el);
  el.scrollIntoView({ block: 'nearest' });
}
async function sendFit(text) {
  const chat = ai;
  text = text.trim();
  if (!chat || chat.busy || !text) return;
  if (chat.messages.length >= AI_MAX) { say('bot', 'This chat has reached its limit. Tap Start again, or use the quick form.'); return; }
  say('user', text);
  const lead = !chat.messages.length && chat.cat ? `I am shopping for ${chat.cat}. ` : '';
  chat.messages.push({ role: 'user', content: (lead + text).slice(0, 300) });
  const input = $('#ai-input');
  input.value = '';
  chat.busy = true;
  quickReplies([]);
  const typing = say('bot typing', '');
  typing.setAttribute('aria-label', 'Typing');
  typing.innerHTML = '<i></i><i></i><i></i>';
  const timer = setTimeout(() => chat.abort.abort(), 25000);
  try {
    const res = await fetch('api/fit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: chat.messages }), signal: chat.abort.signal });
    if (!res.ok) throw Object.assign(new Error('fit ' + res.status), { status: res.status });
    const r = await res.json();
    if (typeof r.message !== 'string' || !r.message) throw new Error('fit reply');
    if (chat !== ai) return; // closed or restarted while waiting
    typing.remove();
    chat.messages.push({ role: 'assistant', content: [r.message, r.reason].filter(Boolean).join(' ').slice(0, 700) });
    say('bot', r.message);
    showMatch(r);
    quickReplies(Array.isArray(r.quick_replies) ? r.quick_replies : []);
  } catch (error) {
    // only fixed text reaches the page; an abort here is our own 25s timer
    const note = error.status === 429 ? AI_BUSY : error.status === 504 || error.name === 'AbortError' ? AI_SLOW : NO_AI;
    if (chat === ai) openForm(chat.cat, note, chat.messages);
  } finally {
    clearTimeout(timer);
    chat.busy = false;
  }
}


/* ---------- shopping guide (rules only) ---------- */
const chat = $('#chat-dialog'), log = $('#chat-log');
function bubble(text, who, actions = []) {
  const el = document.createElement('div');
  el.className = 'bubble ' + who;
  el.textContent = text;
  actions.forEach(([label, run]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.addEventListener('click', run);
    el.append(b);
  });
  log.append(el);
  log.scrollTop = log.scrollHeight;
}
function answer(q) {
  const t = q.toLowerCase();
  const view = id => ['View ' + byId(id).name, () => openProduct(id)];
  const fitAction = ['Open fit finder', () => openFit()];
  const browse = (c = 'All') => [c === 'All' ? 'Browse the collection' : 'Browse ' + c, () => { closeAll(); setCategory(c); scrollToId('collection'); }];
  const price = id => money(byId(id).price);
  if (/[ഀ-ൿ]/.test(t)) {
    if (/വില|രൂപ/.test(t)) return [`ഇവ നിർദ്ദേശിച്ച വിലകളാണ്: ട്രങ്ക് ${price('trunk')}, ബ്രീഫ് ${price('brief')}, വെസ്റ്റ് ${price('vest')}. ഇത് ഡെമോ സ്റ്റോർ ആണ്.`, [browse()]];
    return ['നമസ്കാരം! സ്വാഗതം. ട്രങ്ക്, ബ്രീഫ്, വെസ്റ്റ് എന്നിവ തിരഞ്ഞെടുക്കാനും ശരിയായ സൈസ് കണ്ടെത്താനും സഹായിക്കാം. ഈ വെബ്സൈറ്റ് ഇപ്പോൾ ഡെമോ ആണ്.', [fitAction, browse()]];
  }
  const measured = t.match(/(\d+(?:\.\d+)?)\s*(inches|inch|in\b|cm\b)/);
  if (measured || /\b(size|sizing|measure|waist|chest|fit)/.test(t)) {
    if (!measured) return ['Measure your natural waist for trunks and briefs, or your chest for vests. The fit finder turns it into a suggested size.', [fitAction]];
    const a = { category: /vest|chest/.test(t) ? 'Vests' : 'Trunks', measure: +measured[1], unit: measured[2] === 'cm' ? 'cm' : 'in' };
    const size = computeSize(a);
    return [size ? `For a ${a.measure} ${a.unit} ${a.category === 'Vests' ? 'chest' : 'waist'}, the indicative size is ${size}. Supplier sizing is not final.` : 'That measurement is outside the proposed size chart.', [fitAction]];
  }
  if (/order|track|deliver|shipping|courier|pin ?code|\bcod\b|return|exchange|payment|upi/.test(t)) return ['This is a launch preview, so delivery, returns and payments are not live. You can try the demo bag and checkout.', [['View demo orders', openOrders], ['Open bag', openBag]]];
  if (/budget|under|below|price|cost|cheap|rupee|₹/.test(t)) {
    const m = t.match(/(?:₹|under|below|budget(?: of)?)\s*₹?\s*(\d+)/);
    const max = m ? +m[1] : Infinity;
    const found = products.filter(p => p.price <= max).sort((a, b) => a.price - b.price);
    return found.length ? [`Sample prices until launch:\n${found.map(p => `${p.name}: ${money(p.price)}`).join('\n')}`, found.slice(0, 3).map(p => view(p.id))]
      : [`Nothing in the proposed range is within ${money(max)}.`, [browse()]];
  }
  if (/bamboo|polyamide|modal|cotton|stretch|elastane|fabric|material|compare/.test(t)) {
    const made = key => products.filter(p => p.fabric.includes(key));
    const asked = Object.keys(fabrics).filter(key => t.includes(key === 'micromodal' ? 'modal' : key));
    const keys = asked.length ? asked : Object.keys(fabrics);
    return [`${keys.map(key => `${fabrics[key]}: ${made(key).map(p => p.name).join(', ')}.`).join('\n')}\nThese are proposed fabrics. We do not have full descriptions yet, so we cannot say which is best. Please check with the team on WhatsApp.`,
      keys.map(key => view(made(key)[0].id))];
  }
  if (/kerala|summer|hot|humid|sweat|gym|active|workout/.test(t)) return ['The vest and the signature trunk are the proposed everyday options. We do not have fabric details on warm weather yet.', [view('vest'), view('trunk')]];
  if (/gift|pack|bundle|\bset\b/.test(t)) return [`The Essentials Set has a vest, brief and kerchief (${price('pack')}). The Trunks Trio is a three-pack (${price('trio')}).`, [view('pack'), view('trio')]];
  if (/brief/.test(t)) return [byId('brief').description, [view('brief'), browse('Briefs')]];
  if (/vest|banian/.test(t)) return [byId('vest').description, [view('vest'), browse('Vests')]];
  if (/trunk|boxer|underwear|recommend/.test(t)) return [byId('trunk').description, [view('trunk'), browse('Trunks'), fitAction]];
  if (/thank/.test(t)) return [`You’re welcome. ${tagline}`];
  if (/\b(hi|hello|hey)\b/.test(t)) return ['Hello. Looking for trunks, briefs, vests, fabric advice or a size?', [fitAction, browse()]];
  return ['I can help with product types, fabrics, sample prices, sizing and demo orders. Try “waist 32 inches”, “which fabric” or “under ₹500”.', [fitAction, browse()]];
}
function send(q) {
  q = q.trim();
  if (!q) return;
  bubble(q, 'user');
  const [text, actions] = answer(q);
  bubble(text, 'bot', actions);
}
function openChat() {
  if (!log.children.length) bubble('Hi. This is Ask Fitwerz, a simple rule-based helper. Ask about trunks, briefs, vests, packs or sizing.', 'bot', [['Start fit finder', () => openFit()]]);
  openDialog(chat);
}

/* ---------- events ---------- */
const nav = $('#main-nav'), menuBtn = $('.menu-btn');
const closeMenu = () => { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); };
const actions = {
  whatsapp: () => toast('Our WhatsApp number is coming soon'),
  menu: () => menuBtn.setAttribute('aria-expanded', nav.classList.toggle('open')),
  search: () => { scrollToId('collection'); $('#search').focus({ preventScroll: true }); },
  saved: () => { renderSaved(); openDialog(drawer); },
  bag: openBag,
  'size-guide': openSizeGuide,
  'fit-back': el => { readFit(el.form); fit.step--; renderFit(); },
  'fit-restart': () => { fit.step = 0; renderFit(); },
  'fit-form': () => openForm(ai && ai.cat, '', ai ? ai.messages : []),
  'fit-again': () => startChat(ai ? ai.cat : ''),
  chat: openChat,
  checkout: openCheckout,
  orders: openOrders,
  care: el => openCare(el.dataset.care),
  'copy-link': copyLink,
  privacy: openPrivacy,
  clear: clearData,
  shop: () => { closeAll(); scrollToId('collection'); },
  'clear-filters': () => { setCategory('All'); toTitle(); }
};
document.addEventListener('click', e => {
  if (!e.target.closest('.header')) closeMenu();
  const el = e.target.closest('button,a');
  if (!el) return;
  const d = el.dataset;
  if ('close' in d) el.closest('dialog').close();
  else if (d.category) { setCategory(d.category, el.matches('.tab')); if (!el.matches('.tab')) { closeMenu(); if (el.tagName === 'BUTTON') scrollToId('collection'); } }
  else if (d.product) openProduct(d.product, d.size, d.vest, d.color);
  else if (d.say) sendFit(d.say);
  else if (d.save) toggleSaved(d.save);
  else if (d.swatch) { hold(); showCardColour(d.id, d.swatch); }
  else if (d.fabric) showOnly('All', d.fabric);
  else if (d.pack) openPack(+d.pack);
  else if (d.shop) showOnly(d.shop, null);
  else if (d.qty) { const i = +d.qty; bag[i].qty += +d.delta; if (bag[i].qty < 1) bag.splice(i, 1); write('bag', bag); updateCounts(); renderBag(); }
  else if (d.remove) { bag.splice(+d.remove, 1); write('bag', bag); updateCounts(); renderBag(); }
  else if (d.chat) send(d.chat);
  else if (d.act) { if (el.tagName === 'A') e.preventDefault(); actions[d.act](el); }
  if (el.closest('#main-nav')) closeMenu();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); menuBtn.focus(); } });
document.addEventListener('submit', e => {
  e.preventDefault();
  const form = e.target;
  if (form.id === 'product-form') addToBag(form);
  if (form.id === 'checkout-form') placeOrder(form);
  if (form.id === 'track-form') checkTrack();
  if (form.id === 'fit-form') nextFit(form);
  if (form.id === 'size-form') showSize();
  if (form.id === 'pack-form') addPack();
  if (form.id === 'ai-form') sendFit($('#ai-input').value);
  if (form.id === 'chat-form') { send($('#chat-input').value); $('#chat-input').value = ''; }
});
document.addEventListener('change', e => {
  if (e.target.id === 'sort') applyFilters();
  if (e.target.id === 'fabric-filter') { fabric = e.target.value || null; applyFilters(); }
  if (e.target.id === 'colour-filter') { colour = e.target.value || null; applyFilters(); }
  if (e.target.id === 'size-type') updateSizeLabel();
  const form = e.target.form;
  if (form && form.id === 'pack-form') changePack(e.target);
  if (form && form.id === 'product-form') {
    $('.form-error', form).textContent = '';
    if (e.target.name === 'color') showColour(byId(form.dataset.id), e.target.value);
  }
});
$('#search').addEventListener('input', applyFilters);
const addOption = (select, value, text) => $(select).add(new Option(text, value));
Object.entries(fabrics).forEach(([key, name]) => addOption('#fabric-filter', key, name));
Object.keys(colors).filter(c => singles.some(p => p.images[c])).forEach(c => addOption('#colour-filter', c, c));

/* tagline: written once in data.js */
$$('[data-tagline]').forEach(el => { el.textContent = tagline; });
document.title = `FITWERZ | ${tagline}`;
$('meta[name=description]').content = `${tagline} | Premium men's innerwear: explore the proposed collection, find your size and try the launch preview.`;

/* contact: stays as plain placeholder text until real details are added in data.js */
const handle = contact.instagram.replace(/^@/, '');
$('#contact').innerHTML = `WhatsApp: ${waUrl ? `<a href="${esc(waUrl)}" rel="noopener" target="_blank">${esc(contact.whatsapp)}</a>` : esc(contact.whatsapp)}<br>
  Instagram: ${/\s/.test(handle) ? esc(handle) : `<a href="https://instagram.com/${encodeURIComponent(handle)}" rel="noopener" target="_blank">@${esc(handle)}</a>`}`;

/* floating buttons: Ask Fitwerz above WhatsApp. WhatsApp is a real link only once the number is set */
const waButton = document.createElement(waUrl ? 'a' : 'button');
if (waUrl) waLink(waButton, ''); else { waButton.type = 'button'; waButton.dataset.act = 'whatsapp'; }
waButton.className = 'wa';
waButton.setAttribute('aria-label', 'Chat on WhatsApp');
waButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
const floats = document.createElement('div');
floats.className = 'floats';
floats.innerHTML = '<button type="button" class="ask-float" data-act="chat" aria-haspopup="dialog"><span aria-hidden="true">&#10022;</span> Ask Fitwerz</button>';
floats.append(waButton);
document.body.append(floats);

if (profile) profile.size = computeSize(profile); // the saved measurement, read against the current chart
syncHearts();
updateCounts();
applyFilters();
})();
