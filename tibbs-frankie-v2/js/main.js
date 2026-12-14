import { createScene } from './scene.js';
import { createSequence } from './seq.js';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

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
const nav = $('.nav');
const onScroll = () => { nav.classList.toggle('scrolled', window.scrollY > 40); nav.classList.toggle('dark', window.scrollY < 40); };
window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* ticker + city cards */
const words = ['MUMBAI KA OG ROLL', 'h:दिल है हिंदुस्तानी', 'SERVING SINCE 1969', '220+ OUTLETS', 'h:गरम गरम', 'HOT OFF THE TAWA'];
const run = words.map((w) => `<span class="${w.startsWith('h:') ? 'h' : ''}">${w.replace('h:', '')}<svg><use href="#star"/></svg></span>`).join('');
$('.ticker__in').innerHTML = run + run;
$('.cities').innerHTML = CITIES.map(([c, a]) => `<a class="city reveal" target="_blank" rel="noopener" href="https://www.google.com/maps/search/${encodeURIComponent(`Tibb's Frankie ${a === 'Since 1969' || a === 'Find us' ? '' : a + ' '}${c}`)}"><svg><use href="#pin"/></svg><b>${c}</b><span>${a}</span></a>`).join('');

const beats = (nodes, p) => nodes.forEach((n) => { const [a, b] = n.dataset.beat.split(',').map(Number); n.classList.toggle('on', p >= a && p < b); });
function pinned(sec, fn) {
  fn(0);
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (s) => fn(s.progress) });
}
const barOf = (sec) => { const i = $('.bar i', sec); return (p) => { if (i) i.style.width = `${p * 100}%`; }; };

/* 2. the process: their split-screen reel scrubbed as shot (portrait 9:16, four stacked shots) */
function process() {
  const sec = $('[data-proc]');
  const seq = createSequence($('.proc__cv', sec), 'assets/seq/process', 122);
  const caps = $$('.cap', sec), labs = $$('.proc__labels span', sec), bar = barOf(sec);
  pinned(sec, (p) => { seq.draw(p); beats(caps, p); beats(labs, p); bar(p); });
}

/* 4 + 5. looping videos: captions and progress follow playback time */
function looped(sec, video, nodes, onFrame) {
  const bar = $('.tv__bar i', sec);
  let raf = 0;
  beats(nodes, 0);
  const tick = () => {
    raf = 0;
    if (video.paused) return;
    if (video.duration) {
      const p = video.currentTime / video.duration;
      beats(nodes, p);
      if (bar) bar.style.width = `${p * 100}%`;
    }
    if (onFrame && video.readyState >= 2) onFrame();
    raf = requestAnimationFrame(tick);
  };
  video.addEventListener('play', () => { if (!raf) raf = requestAnimationFrame(tick); });
}
function kitchen() {
  const sec = $('[data-kit]');
  looped(sec, $('.kit__v', sec), $$('.step', sec));
}
function tawa() {
  const sec = $('[data-tawa]'), v = $('.tawa__v', sec), bg = $('.tawa__bg', sec), x = bg.getContext('2d');
  looped(sec, v, $$('.big', sec), () => x.drawImage(v, 0, 0, bg.width, bg.height));
}

/* 7. reels: vertical scroll moves the strip sideways */
function reels() {
  const sec = $('[data-reels]'), track = $('.reels__track', sec);
  pinned(sec, (p) => { const max = Math.max(0, track.scrollWidth - window.innerWidth); track.style.transform = `translate3d(${-max * p}px,0,0)`; });
}

/* lazy videos: load when near, play only while visible */
function videos() {
  const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting) { if (v.dataset.src && !v.src) { v.src = v.dataset.src; } v.play().catch(() => {}); }
    else v.pause();
  }), { rootMargin: '200px 0px' });
  $$('video').forEach((v) => io.observe(v));
}

function reveals() {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15 });
  $$('.reveal').forEach((el) => io.observe(el));
}

async function boot() {
  const bar = $('.loader__bar i');
  process(); kitchen(); tawa(); reels(); videos(); reveals();
  let api = null;
  try {
    api = await createScene($('#gl'), (p) => { bar.style.width = `${p * 100}%`; });
    window.__scene = api;
  } catch (e) { console.warn('3D disabled', e); }
  $('.loader').classList.add('done');
  document.documentElement.classList.add('ready');
  if (api) gsap.to(api, { intro: 1, duration: REDUCED ? 0 : 1.8, ease: 'power3.out', delay: 0.15 });
  ScrollTrigger.refresh();
}
boot();
window.addEventListener("load", () => ScrollTrigger.refresh());
