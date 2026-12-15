import { createScene } from './scene.js';
import { createSequence } from './seq.js';
import LETTERS from './letters.json';
import { MENU, OUTLETS, STATIONS, PICKS } from './data.js';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* flat logo from the same traced lettering as the 3D sign */
const d = LETTERS.map((l) => 'M' + l.pts.map(([x, y]) => `${(x * 75.5).toFixed(1)} ${(-y * 75.5).toFixed(1)}`).join('L') + 'Z').join('');
const LOGO = `<svg viewBox="-101 -43 202 86" aria-hidden="true"><ellipse rx="100" ry="41" fill="#D4141F"/><path d="${d}" fill="#fff" fill-rule="evenodd"/></svg>`;
$$('[data-logo]').forEach((el) => { el.innerHTML = LOGO; });

let lenis = null;
if (window.Lenis && !REDUCED) {
  lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); window.__lenis = lenis;
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const el = $(a.getAttribute('href')); if (!el) return; e.preventDefault();
  const y = a.getAttribute('href') === '#top' ? 0 : el.getBoundingClientRect().top + scrollY - ($('.nav').offsetHeight - 2);
  lenis ? lenis.scrollTo(y) : window.scrollTo({ top: y });
  el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true });
});
const nav = $('.nav'), onScroll = () => nav.classList.toggle('stuck', scrollY > innerHeight * 0.55);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

const beats = (nodes, p) => nodes.forEach((n) => { const [a, b] = n.dataset.beat.split(',').map(Number); n.classList.toggle('on', p >= a && p < b); n.classList.toggle('past', p >= b); });
const pinned = (sec, fn) => { fn(0); ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (s) => fn(s.progress) }); };

/* the triple */
let scene = null, pick = 'chicken', tp = 0;
{
  const sec = $('[data-triple]'), nodes = $$('[data-beat]', sec), panel = $('.pick', sec);
  $('.pick__opts').innerHTML = Object.entries(PICKS).map(([k, [n]]) => `<label><input type="radio" name="pick" value="${k}" ${k === pick ? 'checked' : ''}><span>${n}</span></label>`).join('');
  const price = () => { $('.pick__price').innerHTML = `<b>₹${PICKS[pick][1]}</b> ${PICKS[pick][0]} triple fried rice`; };
  price();
  $('.pick__opts').addEventListener('change', (e) => { pick = e.target.value; price(); if (scene) scene.pick = pick; });
  pinned(sec, (p) => { tp = Math.min(1, p / 0.9); if (scene) scene.triple = tp; beats(nodes, REDUCED ? 1 : tp); panel.inert = !panel.classList.contains('on'); });
}
/* wok over fire: 132 frames scrubbed by scroll */
{
  const sec = $('[data-fire]'), seq = createSequence($('.fire__cv'), 'assets/seq/wok', 132), li = $$('.heat li');
  pinned(sec, (p) => { seq.draw(p); beats(li, p); sec.style.setProperty('--heat', p); });
}

/* menu */
{
  const list = $('.menu__list'), img = $('.menu__photo img'), cap = $('.menu__photo p');
  list.innerHTML = Object.entries(MENU).map(([g, items]) => `<div class="group"><h3>${g}</h3><ul>${items.map(([n, p, v, f]) => `<li class="${v ? 'v' : 'n'}"><button data-img="${f}" data-name="${n}"><i class="mark mark--${v ? 'v' : 'n'}" role="img" aria-label="${v ? 'Veg' : 'Non-veg'}"></i><img src="assets/dish/${f}-s.webp" alt="" loading="lazy" width="200" height="200"><span>${n}</span><b>₹${p}</b></button></li>`).join('')}</ul></div>`).join('');
  const btns = $$('button', list);
  const show = (b) => {
    if (!b || b.classList.contains('on')) return; btns.forEach((x) => x.classList.toggle('on', x === b));
    const src = `assets/dish/${b.dataset.img}.webp`, im = new Image(); im.onload = () => { if (!b.classList.contains('on')) return; img.src = src; img.alt = b.dataset.name; if (!REDUCED) img.animate([{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.2,.8,.2,1)' }); }; im.src = src;
    cap.textContent = b.dataset.name;
  };
  ['mouseover', 'focusin', 'click'].forEach((ev) => list.addEventListener(ev, (e) => show(e.target.closest('button'))));
  show(btns[0]);
  $('.toggle').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; $$('.toggle button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    const veg = b.dataset.f === 'veg'; $$('li', list).forEach((l) => { l.hidden = veg && l.classList.contains('n'); });
    show(btns.find((x) => !x.parentElement.hidden)); ScrollTrigger.refresh();
  });
}

/* outlets */
{
  const ist = () => { const [h, m] = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()).split(':').map(Number); return h + m / 60; };
  const say = (h) => { const x = h % 24, H = Math.floor(x), M = Math.round((x - H) * 60); if (x === 0) return 'midnight'; if (x === 12) return '12 noon'; return `${H % 12 || 12}${M ? ':' + String(M).padStart(2, '0') : ''}${H < 12 ? 'am' : 'pm'}`; };
  const state = (o) => { const n = ist(), hit = o.hours.find(([a, b]) => (n >= a && n < b) || (n + 24 >= a && n + 24 < b)); if (hit) return { open: true, t: `Open till ${say(o.say ? 28 : hit[1])}` }; const wait = (a) => (a - n + 48) % 24, nx = o.hours.map(([a]) => a).sort((a, b) => wait(a) - wait(b))[0]; return { open: false, t: `Closed, opens ${say(nx)}` }; };
  const stops = $('.line__stops'), cards = $('.cards'), train = $('.line__train'); let cur = 3, near = null;
  stops.innerHTML = STATIONS.map((s, i) => `<button data-i="${i}"><i></i><span>${s}</span><small></small></button>`).join('');
  const bs = $$('button', stops);
  const paint = () => {
    bs.forEach((b, i) => { const os = OUTLETS.filter((o) => o.st === i), op = os.filter((o) => state(o).open).length; b.setAttribute('aria-pressed', i === cur); b.classList.toggle('open', op > 0); $('small', b).textContent = op ? (op === os.length ? 'Open now' : `${op} of ${os.length} open`) : 'Closed now'; });
    cards.innerHTML = OUTLETS.filter((o) => o.st === cur).map((o) => { const s = state(o); return `<article class="card"><p class="card__st ${s.open ? 'is-open' : ''}">${s.t}</p><h3>${o.name}</h3><p>${o.addr}</p><p class="card__h">${o.say || o.hours.map(([a, b]) => `${say(a)} to ${say(b)}`).join(', ')}</p>${near === o ? '<p class="card__near">Nearest to you</p>' : ''}<div class="row"><a class="btn" href="tel:${o.tel}">Call to order</a><a class="link" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Raju's Kitchen " + o.name + ' Mumbai')}">Directions</a></div></article>`; }).join('');
    train.style.setProperty('--at', (cur + 0.5) / STATIONS.length);
  };
  stops.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { cur = +b.dataset.i; paint(); ScrollTrigger.refresh(); } });
  paint(); setInterval(paint, 60000);
  const msg = $('#nearmsg');
  $('#near').addEventListener('click', () => {
    if (!navigator.geolocation) { msg.textContent = 'This browser can’t share a location. Pick your station below.'; return; }
    msg.textContent = 'Looking…';
    navigator.geolocation.getCurrentPosition(({ coords: c }) => {
      const km = (o) => { const r = Math.PI / 180, x = (o.geo[1] - c.longitude) * r * Math.cos(((o.geo[0] + c.latitude) / 2) * r), y = (o.geo[0] - c.latitude) * r; return Math.hypot(x, y) * 6371; };
      near = [...OUTLETS].sort((a, b) => km(a) - km(b))[0]; cur = near.st; paint(); msg.textContent = `${near.name} is closest, about ${km(near) < 10 ? km(near).toFixed(1) : Math.round(km(near))} km away.`;
    }, () => { msg.textContent = 'Location is off. Pick your station below.'; }, { timeout: 8000 });
  });
}

async function boot() {
  const bar = $('.loader__bar i');
  try {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]);
    scene = await createScene($('#gl'), (p) => { bar.style.width = `${p * 100}%`; }, { reduced: REDUCED });
    scene.triple = tp; scene.pick = pick; window.__scene = scene;
  } catch (e) { console.warn('3D disabled', e); document.documentElement.classList.add('no3d'); }
  $('.loader').classList.add('done'); document.documentElement.classList.add('ready');
  if (scene) gsap.to(scene, { intro: 1, duration: REDUCED ? 0 : 1.9, ease: 'none', delay: 0.15 });
  ScrollTrigger.refresh();
}
boot();
addEventListener('load', () => ScrollTrigger.refresh());
