import { createScene } from './scene.js';
import { initShop } from './shop.js';

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

const loader = document.querySelector('.loader');
const bar = document.querySelector('.loader__bar i');
const progress = (p) => { if (bar) bar.style.width = Math.round(p * 100) + '%'; };

// smooth scroll
let lenis = null;
if (window.Lenis && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const el = document.querySelector(a.getAttribute('href'));
    if (!el) return;
    e.preventDefault();
    lenis.scrollTo(el, { offset: a.getAttribute('href') === '#top' ? 0 : -80 });
  });
}

initShop(lenis);

function reveals() {
  gsap.utils.toArray('.sechead, .steps li, .cat, .people__copy, .ph, .faq__list details, .rxband__in > *, .trust li').forEach((el) => el.classList.add('rv'));
  ScrollTrigger.batch('.rv', {
    start: 'top 88%',
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.07, overwrite: true }),
  });
  gsap.utils.toArray('.ph img').forEach((img) => {
    gsap.fromTo(img, { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: img, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
}

function packedSteps() {
  const sec = document.querySelector('[data-bag]');
  if (!sec) return;
  const items = [...sec.querySelectorAll('.packed__steps li')];
  const set = (p) => items.forEach((li) => {
    const a = +li.dataset.from, b = +li.dataset.to;
    li.classList.toggle('on', p >= a && p < b);
    li.classList.toggle('done', p >= b);
  });
  set(0);
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (s) => set(s.progress) });
}

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

// cards lean toward the mouse; the pack image shifts the other way for depth
function cardTilt() {
  if (REDUCED || !matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  const grid = document.querySelector('.grid');
  if (!grid) return;
  let cur = null;
  const leave = () => { if (!cur) return; cur.classList.remove('tilt'); ['--rx', '--ry', '--px', '--py'].forEach((k) => cur.style.removeProperty(k)); cur = null; };
  grid.addEventListener('pointermove', (e) => {
    const c = e.target.closest('.card');
    if (c !== cur) leave();
    if (!c) return;
    cur = c;
    const r = c.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
    c.style.setProperty('--rx', (nx * 10).toFixed(2) + 'deg');
    c.style.setProperty('--ry', (-ny * 8).toFixed(2) + 'deg');
    c.style.setProperty('--px', (nx * 2).toFixed(3));
    c.style.setProperty('--py', (ny * 2).toFixed(3));
    c.style.setProperty('--mx', ((nx + 0.5) * 100).toFixed(1) + '%');
    c.style.setProperty('--my', ((ny + 0.5) * 100).toFixed(1) + '%');
    c.classList.add('tilt');
  });
  grid.addEventListener('pointerleave', leave);
}

// rubber stamp comes down on the prescription, leaves ink, lifts away
function rxStamp() {
  const card = document.querySelector('.rxband__card');
  const stamp = card?.querySelector('.stamp'), ink = card?.querySelector('.stampink');
  if (!stamp || !ink) return;
  if (REDUCED) { document.documentElement.classList.add('no-motion'); return; }
  const paper = card.querySelector('.rxpaper'), badge = card.querySelector('.rxcheck');
  gsap.set(badge, { opacity: 0, scale: 0.7 });
  const tl = gsap.timeline({ paused: true, delay: 0.35 });
  tl.fromTo(stamp, { opacity: 0, y: -190, x: -30, scale: 1.3, rotate: -12, filter: 'drop-shadow(0 70px 40px rgba(0,0,0,.28))' },
    { opacity: 1, y: -34, x: 0, scale: 1.04, rotate: -8, filter: 'drop-shadow(0 26px 20px rgba(0,0,0,.32))', duration: 0.7, ease: 'power2.out' })
    .to(stamp, { y: 0, scale: 0.97, filter: 'drop-shadow(0 4px 5px rgba(0,0,0,.45))', duration: 0.16, ease: 'power3.in' })
    .addLabel('hit')
    .fromTo(ink, { opacity: 0, scale: 1.06 }, { opacity: 1, scale: 1, duration: 0.12, ease: 'power2.out' }, 'hit')
    .fromTo(paper, { y: 0 }, { y: 3, duration: 0.07, yoyo: true, repeat: 1, ease: 'power1.inOut' }, 'hit')
    .to(stamp, { y: -8, scale: 1, duration: 0.18, ease: 'power1.out' }, 'hit+=0.16')
    .to(stamp, { y: -210, x: -40, scale: 1.25, rotate: -3, opacity: 0, filter: 'drop-shadow(0 80px 40px rgba(0,0,0,0))', duration: 0.75, ease: 'power2.in' })
    .to(badge, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(2)' }, '-=0.35');
  ScrollTrigger.create({ trigger: card, start: 'top 72%', once: true, onEnter: () => tl.play() });
}

async function boot() {
  let scene = null;
  try {
    scene = await createScene(document.getElementById('gl'), window.STORE, progress);
    window.__scene = scene;
  } catch (e) {
    console.warn('3D unavailable', e);
  }
  progress(1);
  setTimeout(() => {
    loader?.classList.add('done');
    setTimeout(() => loader?.remove(), 700);
    document.documentElement.classList.add('ready');
    const tl = gsap.timeline();
    if (scene) tl.to(scene, { intro: 1, duration: 1.6, ease: 'power3.out' }, 0);
    tl.from('.hero__copy > *', { y: 30, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0.15);
    reveals();
    packedSteps();
    cardTilt();
    rxStamp();
    ScrollTrigger.refresh();
    scene?.measure();
  }, 250);
  window.addEventListener('load', () => { ScrollTrigger.refresh(); scene?.measure(); });
  ScrollTrigger.addEventListener('refresh', () => scene?.measure());
}
boot();
