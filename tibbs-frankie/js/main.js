import { createScene } from './scene.js';
import { createSequence } from './seq.js';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// cities with Tibb's outlets found in public listings (store to confirm the full list)
const CITIES = [['Mumbai', 'Since 1969'], ['Thane', 'Mira Road'], ['Delhi', 'Sheikh Sarai'], ['Hyderabad', 'Find us'], ['Chennai', 'Purasawalkam'], ['Coimbatore', 'Race Course'], ['Dubai', 'Karama']];

/* smooth scroll */
let lenis = null;
if (window.Lenis && !REDUCED) {
  lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.getAttribute('href').length < 2) return;
  const el = $(a.getAttribute('href'));
  if (!el) return;
  e.preventDefault();
  lenis ? lenis.scrollTo(el, { offset: 0 }) : el.scrollIntoView({ behavior: 'smooth' });
});
window.addEventListener('scroll', () => $('.nav').classList.toggle('scrolled', window.scrollY > 40), { passive: true });

/* ticker */
const words = ['MUMBAI KA OG ROLL', 'h:दिल है हिंदुस्तानी', 'SERVING SINCE 1969', '220+ OUTLETS', 'h:गरम गरम', 'HOT OFF THE TAWA'];
const run = words.map((w) => `<span class="${w.startsWith('h:') ? 'h' : ''}">${w.replace('h:', '')}<svg><use href="#star"/></svg></span>`).join('');
$('.ticker__in').innerHTML = run + run;

const beats = (nodes, p) => nodes.forEach((n) => { const [a, b] = n.dataset.beat.split(',').map(Number); n.classList.toggle('on', p >= a && p < b); });

/* 1. hero copy (the 3D lives in scene.js) */
function hero() {
  const sec = $('[data-hero]'), title = $('.hero__title', sec), intro = $('.hero__intro', sec), cue = $('.cue', sec), bs = $$('.beat', sec);
  const set = (p) => {
    const out = sm(0.04, 0.24, p), back = sm(0.86, 0.98, p);
    title.style.opacity = String(Math.max(1 - out, back * 0.35));
    title.style.transform = `scale(${1 + out * 0.25 - back * 0.25})`;
    intro.style.opacity = String(1 - sm(0.02, 0.14, p));
    intro.style.pointerEvents = p > 0.1 ? 'none' : '';
    cue.style.opacity = String(1 - sm(0, 0.05, p));
    beats(bs, p);
  };
  set(0);
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (s) => set(s.progress) });
}

/* 2. story: the big year ticks as chapters pass */
function story() {
  const yr = $('[data-year]');
  let cur = 1967;
  $$('.chapter').forEach((ch) => ScrollTrigger.create({
    trigger: ch, start: 'top 60%', end: 'bottom 40%',
    onToggle: (s) => {
      if (!s.isActive) return;
      const to = Number(ch.dataset.y), obj = { v: cur };
      gsap.to(obj, { v: to, duration: 0.9, ease: 'power2.out', onUpdate: () => { yr.textContent = Math.round(obj.v); } });
      cur = to;
    },
  }));
  $$('.frame').forEach((f) => gsap.fromTo(f, { y: 60 }, { y: -30, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } }));
}

/* 3. how it's made: each step gets an equal share of scroll */
function making() {
  const sec = $('[data-make]');
  const N = 115, seq = createSequence($('.tv canvas', sec), 'assets/seq/make', N);
  const bs = $$('.step', sec), bg = $('.make__bg', sec), bar = $('.make__bar i', sec);
  const map = [[0, 0], [0.3, 53], [0.45, 60], [0.75, 89], [1, 114]];
  const colours = ['#1C2FA0', '#E3171E', '#11A39B', '#F28C1B'];
  const set = (p) => {
    let f = 0;
    for (let i = 1; i < map.length; i++) if (p <= map[i][0]) { const [a, fa] = map[i - 1], [b, fb] = map[i]; f = fa + (fb - fa) * ((p - a) / (b - a)); break; }
    seq.draw(f / (N - 1));
    beats(bs, p);
    const step = p < 0.3 ? 0 : p < 0.45 ? 1 : p < 0.75 ? 2 : 3;
    bg.style.background = colours[step];
    bar.style.transform = `scaleX(${p})`;
  };
  set(0);
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (s) => set(s.progress) });
}

/* 5. road: milestones slide past as the truck drives */
function road() {
  const sec = $('[data-truck]'), box = $('.stones', sec);
  box.innerHTML = CITIES.map(([c, s]) => `<a class="stone" href="https://www.google.com/maps/search/${encodeURIComponent("Tibb's Frankie " + c)}" target="_blank" rel="noopener"><b>${c.toUpperCase()}</b><span>${s.toUpperCase()}</span></a>`).join('');
  const stones = $$('.stone', box), sky = $('.road__sky', sec), strip = $('.road__strip i', sec);
  const set = (p) => {
    const W = window.innerWidth, gap = Math.max(240, W * 0.3), total = gap * (stones.length - 1);
    stones.forEach((st, i) => { st.style.transform = `translateX(${W * 1.05 + i * gap - p * (total + W * 1.2)}px)`; });
    sky.style.backgroundPositionX = `${-p * 600}px, ${-p * 600}px`;
    strip.style.transform = `translateX(${-(p * 2400) % 140}px)`;
  };
  set(0);
  window.addEventListener('resize', () => set(ScrollTrigger.getById('road')?.progress || 0));
  ScrollTrigger.create({ id: 'road', trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (s) => set(s.progress) });
}

/* 6. reels play only on screen */
function reels() {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
  }), { threshold: 0.35 });
  $$('.reel video').forEach((v) => io.observe(v));
}

function reveals() {
  $$('.menu__head > *, .sticker, .board, .reels__head > *, .reel, .ticket, .chapter__txt, .story__side > *').forEach((el) => el.classList.add('rv'));
  ScrollTrigger.batch('.rv', { start: 'top 90%', onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.8, ease: 'back.out(1.6)', stagger: 0.07, overwrite: true }) });
}

async function boot() {
  const bar = $('.loader__bar i');
  const progress = (p) => { if (bar) bar.style.width = Math.round(p * 100) + '%'; };
  hero(); story(); making(); road(); reels();
  const labels = {};
  $$('[data-label]').forEach((el) => { labels[el.dataset.label] = el; });
  let scene = null;
  try { scene = await createScene($('#gl'), labels, progress); window.__scene = scene; } catch (e) { console.warn('3D unavailable', e); }
  progress(1);
  setTimeout(() => {
    $('.loader').classList.add('done');
    document.documentElement.classList.add('ready');
    const tl = gsap.timeline();
    if (scene) tl.to(scene, { intro: 1, duration: 1.6, ease: 'back.out(1.4)' }, 0);
    tl.from('.hero__title span', { y: 120, opacity: 0, duration: 0.9, ease: 'back.out(1.7)', stagger: 0.12 }, 0.1);
    tl.from('.hero__intro > *', { y: 30, opacity: 0, duration: 0.7, ease: 'power3.out', stagger: 0.08 }, 0.35);
    reveals();
    ScrollTrigger.refresh();
    scene?.measure();
  }, 250);
  window.addEventListener('load', () => ScrollTrigger.refresh());
}
boot();
