import { createScene } from './scene.js';
import { createSequence } from './seq.js';
import { crestSVG } from './crest2d.js';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* crest marks (nav, loader, academy card, footer) */
$$('[data-crest]').forEach((el) => { el.innerHTML = crestSVG(); });

/* smooth scroll + nav */
let lenis = null;
if (window.Lenis && !REDUCED) {
  lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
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
  lenis ? lenis.scrollTo(el) : el.scrollIntoView({ behavior: 'smooth' });
});
const nav = $('.nav');
const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 40);
window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* marquee */
const words = ['Balayage', 'Miracle Mix', 'Gel polish', 'Japanese polishes', 'Nail art', 'Hair colour', 'Skin', 'Academy'];
const run = words.map((w) => `<span>${w}<svg><use href="#spark"/></svg></span>`).join('');
$('.marquee__in').innerHTML = run + run;

const beats = (nodes, p) => nodes.forEach((n) => { const [a, b] = n.dataset.beat.split(',').map(Number); n.classList.toggle('on', p >= a && p < b); });
function pinned(sec, fn) {
  fn(0);
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (s) => fn(s.progress) });
}
const progOf = (sec) => { const i = $('.prog i', sec); return (p) => { if (i) i.style.width = `${p * 100}%`; }; };

/* 2. balayage: 115 frames, drawn sharp in the mirror and blurred behind it */
function balayage() {
  const sec = $('[data-bal]');
  const seq = createSequence([$('.bal__cv', sec), $('.bal__bg', sec)], 'assets/seq/balayage', 115);
  const b = $$('.beats li', sec), prog = progOf(sec);
  pinned(sec, (p) => { seq.draw(p); beats(b, p); prog(p); });
}

/* 4. miracle mix: 138 frames, steps follow the footage */
function miracle() {
  const sec = $('[data-mir]');
  const seq = createSequence($('.mir__cv', sec), 'assets/seq/miracle', 138);
  const steps = $$('.steps li', sec), prog = progOf(sec);
  pinned(sec, (p) => { seq.draw(p); beats(steps, p); prog(p); });
}

/* 6. membership: section progress flips the 3D card and swaps the copy */
let scene = null;
function membership() {
  const sec = $('[data-mem]'), faces = $$('.mem__face', sec);
  pinned(sec, (p) => { const q = Math.min(1, Math.max(0, (p - 0.2) / 0.6)); if (scene) scene.card = q; beats(faces, q); });
}

/* gentle parallax on the nail wall */
function parallax() {
  $$('[data-par]').forEach((el) => {
    const k = parseFloat(el.dataset.par);
    gsap.fromTo(el, { yPercent: -k * 100 }, { yPercent: k * 100, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

/* videos: load when near, play only while on screen */
function videos() {
  const io = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting) { if (v.dataset.src && !v.getAttribute('src')) v.src = v.dataset.src; v.play().catch(() => {}); }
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
  balayage(); miracle(); membership(); parallax(); videos(); reveals();
  try {
    scene = await createScene($('#gl'), (p) => { bar.style.width = `${p * 100}%`; });
    window.__scene = scene;
  } catch (e) { console.warn('3D disabled', e); }
  $('.loader').classList.add('done');
  document.documentElement.classList.add('ready');
  if (scene) gsap.to(scene, { intro: 1, duration: REDUCED ? 0 : 2.2, ease: 'power3.out', delay: 0.2 });
  ScrollTrigger.refresh();
}
boot();
window.addEventListener('load', () => ScrollTrigger.refresh());
