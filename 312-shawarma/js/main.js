import { createScene } from './scene.js';

const { gsap, ScrollTrigger } = window;
gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- outlined text (sticker look) ---------- */
function ring(layers, extra = []) {
  const out = [];
  for (const [r, c] of layers) {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      out.push(`${(Math.cos(a) * r).toFixed(3)}em ${(Math.sin(a) * r).toFixed(3)}em 0 ${c}`);
    }
  }
  return out.concat(extra).join(',');
}
const OUTLINES = {
  title: ring([[0.045, '#FFF8EC']], ['0 0.085em 0 rgba(90,20,0,.16)']),
  sticker: ring([[0.07, '#1A0F0A'], [0.15, '#FFF8EC']], ['0 0.2em 0 rgba(0,0,0,.12)']),
  brand: ring([[0.035, '#1A0F0A']], ['0 0.07em 0 #1A0F0A', '0 0.09em 0 #1A0F0A']),
  logo: ring([[0.07, '#1A0F0A']], ['0 0.1em 0 #1A0F0A']),
};
// stickers paint their outline on the parent; split children inherit text-shadow.
document.querySelectorAll('[data-outline]').forEach((el) => { el.style.textShadow = OUTLINES[el.dataset.outline]; });

/* ---------- split helpers ---------- */
function splitWords(el) {
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = part;
          w.append(wi); frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR' && n.tagName !== 'svg') {
        if (n.classList.contains('scribble-wrap')) {
          // keep the wrapper (and its svg) intact; split only its text
          const text = n.firstChild;
          const w = document.createElement('span'); w.className = 'w';
          const wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = text.textContent;
          w.append(wi); text.replaceWith(w);
        } else walk(n);
      }
    });
  };
  walk(el);
  return el.querySelectorAll('.wi');
}
function splitChars(el) {
  const t = el.textContent; el.textContent = '';
  return [...t].map((ch) => { const s = document.createElement('span'); s.className = 'c'; s.textContent = ch; el.append(s); return s; });
}

const heroChars = [...document.querySelectorAll('[data-chars]')].flatMap(splitChars);
document.querySelectorAll('[data-split]').forEach((el) => { el._words = splitWords(el); });

/* ---------- smooth scroll ---------- */
const lenis = new window.Lenis({ duration: 1.15, smoothWheel: !reduce, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
lenis.stop();
window.__lenis = lenis;
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);
document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const id = a.getAttribute('href');
  if (id.length < 2) return;
  e.preventDefault();
  closeMenu();
  lenis.scrollTo(id === '#top' ? 0 : id, { duration: 1.6 });
}));

/* ---------- menu overlay ---------- */
const menuBtn = document.querySelector('[data-menu-open]');
function closeMenu() { document.body.classList.remove('menu-open'); menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.addEventListener('click', () => {
  const open = document.body.classList.toggle('menu-open');
  menuBtn.setAttribute('aria-expanded', String(open));
});

/* ---------- loader ---------- */
const countEl = document.querySelector('[data-count]');
const shown = { v: 0 };
let real = 0;
const counter = gsap.to(shown, {
  v: 100, duration: 2.2, ease: 'power1.inOut', paused: false,
  onUpdate: () => { countEl.textContent = Math.round(Math.min(shown.v, 20 + real * 80)); },
});

// hide elements that animate in
gsap.set(heroChars, { yPercent: 115, rotate: () => gsap.utils.random(-12, 12) });
gsap.set('.sticker--a, .sticker--b', { scale: 0, rotate: 0 });
gsap.set('.hero__brand', { yPercent: 60, opacity: 0 });
gsap.set('.hero__copy, .hero__scroll, .nav', { opacity: 0, y: 20 });

async function boot() {
  await document.fonts.ready;
  await Promise.all(['128px "Luckiest Guy"', '62px "Anton"', '600 30px "Barlow Condensed"'].map((f) => document.fonts.load(f)));
  let scene = null;
  try {
    scene = await createScene(document.getElementById('gl'), (p) => { real = p; });
  } catch (err) {
    console.error('3D scene failed', err);
  }
  real = 1;
  window.__scene = scene;
  await new Promise((r) => (counter.progress() >= 1 ? r() : counter.eventCallback('onComplete', r)));
  countEl.textContent = '100';
  intro(scene);
}

function intro(scene) {
  const tl = gsap.timeline();
  tl.to('.loader__inner', { scale: 0.6, opacity: 0, duration: 0.45, ease: 'back.in(2)' })
    .to('.loader', { yPercent: -112, duration: 1.05, ease: 'power4.inOut' }, '-=0.05')
    .add(() => { document.body.classList.remove('is-loading'); }, '-=0.5')
    .to(heroChars, { yPercent: 0, rotate: 0, duration: 0.9, ease: 'back.out(1.7)', stagger: 0.035 }, '-=0.55')
    .to(scene || {}, { intro: 1, duration: 1.6, ease: 'power3.out' }, '-=0.85')
    .to('.hero__brand', { yPercent: 0, opacity: 1, duration: 0.8, ease: 'back.out(2)' }, '-=1.1')
    .to('.sticker--a', { scale: 1, rotate: -16, duration: 0.7, ease: 'back.out(3)' }, '-=0.7')
    .to('.sticker--b', { scale: 1, rotate: 12, duration: 0.7, ease: 'back.out(3)' }, '-=0.55')
    .to('.hero__copy, .hero__scroll, .nav', { opacity: 1, y: 0, duration: 0.6, stagger: 0.06 }, '-=0.6')
    .add(() => { lenis.start(); scene && scene.measure(); ScrollTrigger.refresh(); setupScroll(); document.querySelector('.loader')?.remove(); });
}

/* ---------- scroll animations ---------- */
function setupScroll() {
  // hero parallax: words drift apart, brand sinks
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
    .to('.hero__the', { xPercent: -40, ease: 'none' }, 0)
    .to('.hero__word', { xPercent: 18, ease: 'none' }, 0)
    .to('.hero__brand', { yPercent: 80, rotate: -8, ease: 'none' }, 0)
    .to('.sticker--a', { y: -120, rotate: -40, ease: 'none' }, 0)
    .to('.sticker--b', { y: -60, rotate: 40, ease: 'none' }, 0);

  // word reveals
  document.querySelectorAll('[data-split]').forEach((el) => {
    gsap.from(el._words, {
      yPercent: 110, rotate: 6, duration: 1, ease: 'power4.out', stagger: 0.05,
      scrollTrigger: { trigger: el, start: 'top 82%', toggleActions: 'play none none reverse' },
    });
  });

  // big story titles also scale up slightly while passing
  document.querySelectorAll('.story__big').forEach((el) => {
    gsap.fromTo(el, { scale: 0.92 }, { scale: 1.04, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  gsap.from('.story__icons span', {
    scale: 0, rotate: -90, stagger: 0.1, duration: 0.6, ease: 'back.out(3)',
    scrollTrigger: { trigger: '.story__icons', start: 'top 85%', toggleActions: 'play none none reverse' },
  });

  // spit section
  gsap.timeline({ scrollTrigger: { trigger: '.spit', start: 'top bottom', end: 'bottom top', scrub: true } })
    .fromTo('.spit__title span:first-child', { x: '-30vw' }, { x: '6vw', ease: 'none' }, 0)
    .fromTo('.spit__title span:last-child', { x: '30vw' }, { x: '-6vw', ease: 'none' }, 0)
    .fromTo('.heater', { scale: 0.85 }, { scale: 1.05, ease: 'none' }, 0);
  gsap.from('.spit__facts li', {
    opacity: 0, y: 40, stagger: 0.15, duration: 0.8, ease: 'power3.out',
    scrollTrigger: { trigger: '.spit', start: 'top 45%', toggleActions: 'play none none reverse' },
  });

  // menu
  const scribble = document.querySelector('.scribble path');
  const len = scribble.getTotalLength();
  gsap.set(scribble, { strokeDasharray: len, strokeDashoffset: len });
  gsap.to(scribble, { strokeDashoffset: 0, duration: 1, ease: 'power2.inOut', scrollTrigger: { trigger: '.menu__title', start: 'top 60%', toggleActions: 'play none none reverse' } });
  gsap.from('.menu__head .sticker', { scale: 0, rotate: 30, duration: 0.7, ease: 'back.out(3)', scrollTrigger: { trigger: '.menu__head', start: 'top 80%' } });
  gsap.from('.menu__lede, .menu__head .btn', { opacity: 0, y: 30, stagger: 0.1, duration: 0.7, scrollTrigger: { trigger: '.menu__lede', start: 'top 88%' } });

  gsap.from('.card', {
    y: 220, rotate: (i) => (i % 2 ? 25 : -25), opacity: 0, duration: 1.1, ease: 'back.out(1.4)', stagger: 0.09,
    scrollTrigger: { trigger: '.cards', start: 'top 85%' },
  });
  gsap.from('.mascot', { scale: 0, rotate: -200, duration: 1, ease: 'back.out(2)', scrollTrigger: { trigger: '.cards', start: 'top 75%' } });
  gsap.to('.mascot', { rotate: 12, y: -40, ease: 'none', scrollTrigger: { trigger: '.cards', start: 'top bottom', end: 'bottom top', scrub: true } });
  document.querySelectorAll('.card').forEach((card, i) => {
    gsap.to(card, { y: (i % 2 ? -50 : 40), ease: 'none', scrollTrigger: { trigger: '.cards', start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  gsap.from('.list li', {
    opacity: 0, x: -60, stagger: 0.07, duration: 0.7, ease: 'power3.out',
    scrollTrigger: { trigger: '.list', start: 'top 85%' },
  });

  // visit
  gsap.from('.visit__card', { y: 120, rotate: -4, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.visit', start: 'top 75%' } });
  gsap.from('.visit__photo', { y: 160, rotate: 14, opacity: 0, duration: 1.1, ease: 'back.out(1.3)', scrollTrigger: { trigger: '.visit', start: 'top 70%' } });

  // footer
  gsap.from('.foot__word', { yPercent: 60, opacity: 0, duration: 1, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.foot', start: 'top 85%' } });
  gsap.from('.foot__hindi', { scale: 0, rotate: 30, duration: 0.7, ease: 'back.out(3)', scrollTrigger: { trigger: '.foot', start: 'top 80%' } });

  // nav goes light on dark sections
  ScrollTrigger.create({
    trigger: '.story', start: 'top 60px', endTrigger: '.spit', end: 'bottom 60px',
    onToggle: (self) => document.body.classList.toggle('nav-dark', self.isActive),
  });

  window.addEventListener('resize', () => { window.__scene && window.__scene.measure(); });
  ScrollTrigger.addEventListener('refresh', () => window.__scene && window.__scene.measure());
}

/* ---------- marquee (speeds up / reverses with scroll velocity) ---------- */
{
  const track = document.querySelector('.marquee__track');
  const row = track.querySelector('.marquee__row');
  for (let i = 0; i < 3; i++) track.append(row.cloneNode(true));
  let x = 0, dir = 1;
  gsap.ticker.add((_, dt) => {
    const v = lenis.velocity || 0;
    if (Math.abs(v) > 0.5) dir = Math.sign(v);
    x -= (dt / 1000) * (90 + Math.abs(v) * 25) * dir;
    const w = row.offsetWidth;
    if (w) { x %= w; if (x > 0) x -= w; }
    track.style.transform = `translate3d(${x}px,0,0) rotate(0.001deg)`;
  });
}

/* ---------- menu row hover image ---------- */
{
  const img = document.querySelector('.list__float');
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine) {
    const xTo = gsap.quickTo(img, 'x', { duration: 0.5, ease: 'power3' });
    const yTo = gsap.quickTo(img, 'y', { duration: 0.5, ease: 'power3' });
    let rot = 0, px = -1, py = -1;
    const hide = () => gsap.to(img, { opacity: 0, scale: 0.6, duration: 0.3, overwrite: 'auto' });
    window.addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; xTo(px + 30); yTo(py - 150); });
    // rows slide out from under a still pointer while scrolling: hide unless still over one
    lenis.on('scroll', () => {
      const el = px >= 0 && document.elementFromPoint(px, py);
      if (!el || !el.closest('.list li')) hide();
    });
    document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', hide));
    document.querySelectorAll('.list li').forEach((li) => {
      li.addEventListener('pointerenter', () => {
        img.src = li.dataset.img;
        rot = gsap.utils.random(-10, 10);
        gsap.to(img, { opacity: 1, scale: 1, rotate: rot, duration: 0.4, ease: 'back.out(2)', overwrite: 'auto' });
      });
      li.addEventListener('pointerleave', hide);
    });
  }
}

/* ---------- embers ---------- */
{
  const box = document.querySelector('.embers');
  for (let i = 0; i < 26; i++) {
    const e = document.createElement('i');
    e.style.left = `${30 + Math.random() * 40}%`;
    e.style.setProperty('--dx', `${(Math.random() - 0.5) * 200}px`);
    e.style.animationDuration = `${4 + Math.random() * 5}s`;
    e.style.animationDelay = `${-Math.random() * 8}s`;
    const s = 2 + Math.random() * 4;
    e.style.width = e.style.height = `${s}px`;
    box.append(e);
  }
}

/* ---------- reels: only play while on screen ---------- */
{
  const vids = document.querySelectorAll('.card video, .visit__photo video');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { const p = e.target.play(); if (p) p.catch(() => {}); }
      else e.target.pause();
    });
  }, { threshold: 0.15 });
  vids.forEach((v) => { v.muted = true; io.observe(v); });
}

boot();
