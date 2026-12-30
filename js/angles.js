/* "All angles" in Try Fit: the client's model photos side by side; tap one to open it large.
   Kept apart from js/site.js so converting a new client file does not erase it. */
(() => {
const preview = document.getElementById('quickModelPreview');
const page = document.getElementById('productOverlay');
const label = document.getElementById('quickModelLabel');
const picture = document.getElementById('quickModelImage');
const stage = document.getElementById('fwModelStage');
const controls = preview?.querySelector('.fw-view-controls');
if (!page || !label || !picture || !stage || !controls) return;

const row = document.createElement('div');
row.className = 'fw-rotation-tools';
row.innerHTML = '<button class="fw-tool" type="button" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zm9 0h7v7h-7zM4 13h7v7H4zm9 0h7v7h-7z"/></svg>All angles</button>';
const toggle = row.firstElementChild;
controls.querySelector('.fw-angle-row').after(row);
const grid = document.createElement('div');
grid.className = 'fw-angles';
grid.setAttribute('role', 'group');
grid.setAttribute('aria-label', 'All viewing angles');
stage.after(grid);

const isOpen = () => preview.classList.contains('fw-angles-on');

function fill() {
  // only the angles this product has: the client hides the buttons for the others
  const buttons = [...controls.querySelectorAll('[data-fw-angle]')].filter(b => !b.hidden);
  grid.dataset.count = buttons.length;
  grid.replaceChildren(...buttons.map(button => {
    const name = button.textContent.trim();
    const tile = document.createElement('button');
    tile.type = 'button';
    const img = new Image();
    img.src = picture.getAttribute('src').replace(/-(front|right|back|left)\.webp$/, `-${name.toLowerCase()}.webp`);
    img.alt = `${name} view of ${label.textContent}`;
    const caption = document.createElement('span');
    caption.textContent = name;
    tile.append(img, caption);
    tile.addEventListener('click', () => { button.click(); close(); stage.focus({ preventScroll: true }); });
    return tile;
  }));
}

function close() {
  preview.classList.remove('fw-angles-on');
  toggle.setAttribute('aria-pressed', 'false');
}

toggle.addEventListener('click', () => {
  if (isOpen()) return close();
  document.querySelector('#fwSpin[aria-pressed="true"]')?.click();   // stop auto rotate
  grid.style.height = `${stage.offsetHeight}px`;                      // same space, so the page does not jump
  fill();
  preview.classList.add('fw-angles-on');
  toggle.setAttribute('aria-pressed', 'true');
});
// any of the client's own controls goes back to the single view
controls.addEventListener('click', e => { if (!row.contains(e.target)) close(); }, true);

const watch = new MutationObserver(() => { if (preview.hidden || page.hidden) close(); });
watch.observe(preview, { attributes: true, attributeFilter: ['hidden'] });
watch.observe(page, { attributes: true, attributeFilter: ['hidden'] });
// a colour or product change rewrites the label
new MutationObserver(() => { if (isOpen()) fill(); }).observe(label, { childList: true, characterData: true, subtree: true });
})();
