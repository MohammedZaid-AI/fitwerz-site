/* Motion. The site is complete without this file: it only adds movement. */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// moving strip: blue bars and the tagline, in two identical halves so the CSS loop is seamless
const unit = `<span class="mark"><i></i><i></i><i></i></span><b>${window.FITWERZ.tagline}</b>`;
const half = `<span>${unit.repeat(calm ? 1 : 12)}</span>`;
$('#marquee').innerHTML = calm ? half : half + half;

const loader = $('#loader');
loader.addEventListener('animationend', e => { if (e.target === loader) loader.remove(); });

if (calm || !window.gsap || !window.ScrollTrigger) return;
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
document.documentElement.classList.add('js-anim');

/* 2. hero: headline line by line, starting as the loader lifts */
const lift = loader.getAnimations ? loader.getAnimations().find(a => a.animationName === 'ld-lift') : null;
const wait = lift && getComputedStyle(loader).display !== 'none' ? Math.max(0, 1.65 - (lift.currentTime || 0) / 1000) : 0;
gsap.timeline({ delay: wait, defaults: { ease: 'power4.out' } })
  .from('.hero .line>span', { yPercent: 115, duration: 1.1, stagger: .16 })
  .from('.hero .eyebrow, .hero-text, .hero-actions', { y: 24, autoAlpha: 0, duration: .8, stagger: .1 }, .25)
  .from('.hero-bars i', { xPercent: -130, autoAlpha: 0, duration: 1, stagger: .12 }, .1)
  .from('.hero-man', { x: 56, autoAlpha: 0, duration: 1.1 }, .2)
  .from('.hero-card', { autoAlpha: 0, scale: .85, duration: .6, stagger: .12 }, .6);

const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
if (fine) {
  // the cards drift a little with the mouse, each by its own amount
  const hero = $('.hero'), wide = matchMedia('(min-width: 1041px)');
  const drift = $$('.hero-card').map((card, i) => ({ depth: [16, 10, 22][i], x: gsap.quickTo(card, 'x', { duration: .7, ease: 'power3' }), y: gsap.quickTo(card, 'y', { duration: .7, ease: 'power3' }) }));
  const move = (dx, dy) => drift.forEach(d => { d.x(dx * d.depth); d.y(dy * d.depth); });
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    if (wide.matches) move((e.clientX - r.left) / r.width - .5, (e.clientY - r.top) / r.height - .5);
  });
  hero.addEventListener('pointerleave', () => move(0, 0));

  /* 7. buttons lean toward the cursor */
  let current = null;
  const release = () => { if (current) gsap.to(current, { x: 0, y: 0, duration: .5, ease: 'elastic.out(1,.45)' }); current = null; };
  document.addEventListener('pointermove', e => {
    const b = e.target.closest ? e.target.closest('.btn:not(.full)') : null;
    if (b !== current) release();
    if (!b) return;
    current = b;
    const r = b.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2;
    const y = e.clientY - r.top - r.height / 2;
    gsap.to(b, { x: x * .22, y: y * .3, duration: .3, ease: 'power2.out', overwrite: 'auto' });
  });
  document.documentElement.addEventListener('pointerleave', release);
}

/* 5. product cards rise in with a stagger, again after every filter change */
let seenGrid = false;
const rise = cards => gsap.fromTo(cards, { y: 60, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .75, stagger: .09, ease: 'power3.out', overwrite: true, clearProps: 'transform' });
const all = $$('.card');
gsap.set(all, { y: 60, autoAlpha: 0 });
ScrollTrigger.create({ trigger: '#grid', start: 'top 85%', once: true, onEnter: () => { seenGrid = true; rise($$('.card:not([hidden])')); } });
let refreshTimer;
document.addEventListener('fitwerz:filtered', e => {
  if (seenGrid && e.detail.length) rise(e.detail);
  clearTimeout(refreshTimer);
  // "safe" refresh waits for scrolling to stop: a plain one cancels the smooth scroll to the collection
  refreshTimer = setTimeout(() => ScrollTrigger.refresh(true), 120);
});

/* 6. lifestyle photo: slow zoom and drift */
gsap.fromTo('.lifestyle-photo picture', { scale: 1.22, yPercent: -5 }, { scale: 1.02, yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.lifestyle', start: 'top bottom', end: 'bottom top', scrub: true } });

/* 8. heading underlines, counters, and gentle section reveals */
$$('.u').forEach(u => ScrollTrigger.create({ trigger: u, start: 'top 88%', once: true, onEnter: () => u.classList.add('drawn') }));
$$('[data-count]').forEach(el => {
  const n = { v: 0 }, to = +el.dataset.count;
  el.textContent = '0';
  gsap.to(n, { v: to, duration: 1.6, ease: 'power1.inOut', onUpdate: () => { el.textContent = Math.round(n.v); }, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
});
['.values>div', '.fabric-grid article', '.fit-steps li'].forEach(sel => {
  gsap.from(sel, { y: 36, autoAlpha: 0, duration: .7, stagger: .1, ease: 'power3.out', scrollTrigger: { trigger: $(sel).parentElement, start: 'top 90%', once: true } });
});

document.fonts.ready.then(() => ScrollTrigger.refresh());
addEventListener('load', () => ScrollTrigger.refresh());
})();
