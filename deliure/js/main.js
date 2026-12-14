import { createScene } from './scene.js';
import { createSequence } from './seq.js';

const gsap = window.gsap, ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ZOMATO = 'https://link.zomato.com/xqzv/z6997do8?city_id=3&service_type=delivery&category_id=BAKERY&source=qr_marketing';

// neighbourhoods named in Deliure's posts and public listings (store to confirm the full list of 17)
const AREAS = ['Colaba', 'Mumbai Central', 'Mahim', 'Andheri West', 'Jogeshwari', 'Malad', 'Mulund'];

/* smooth scroll */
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
  lenis ? lenis.scrollTo(el, { offset: a.getAttribute('href') === '#top' ? 0 : -10 }) : el.scrollIntoView({ behavior: 'smooth' });
});
window.addEventListener('scroll', () => $('.nav').classList.toggle('scrolled', window.scrollY > 40), { passive: true });

/* outlets */
$('.areas').innerHTML = AREAS.map((a) => `<li><a href="https://www.google.com/maps/search/${encodeURIComponent('Deliure ' + a + ' Mumbai')}" target="_blank" rel="noopener"><svg><use href="#pin"/></svg>${a}</a></li>`).join('') + '<li><a class="more" href="https://www.google.com/maps/search/Deliure+Mumbai" target="_blank" rel="noopener">+ 10 more</a></li>';
void ZOMATO;

/* beats: show the one whose [from,to] range contains p */
function beats(nodes, p) {
  nodes.forEach((n) => { const [a, b] = n.dataset.beat.split(',').map(Number); n.classList.toggle('on', p >= a && p < b); });
}

/* 1. hero: arch opens as the cloche lifts; frames scrub */
function hero() {
  const sec = $('[data-hero]');
  const arch = $('.arch', sec), intro = $('.hero__intro', sec), cue = $('.cue', sec);
  const seq = createSequence($('canvas', arch), 'assets/seq/pour', 82);
  const bs = $$('.beat', sec);
  const R = '999px 999px 20px 20px';
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const set = (p) => {
    const open = sm(0.06, 0.36, p);
    arch.style.clipPath = `inset(${(1 - open) * 100}% 0 0 0 round ${R})`;
    arch.style.transform = `translateX(-50%) translateY(${(1 - sm(0.36, 0.62, p)) * 5.5}vh) scale(${0.94 + 0.06 * open + 0.06 * sm(0.4, 0.7, p)})`;
    seq.draw(sm(0.28, 0.97, p));
    intro.style.opacity = String(1 - sm(0.02, 0.2, p));
    intro.style.transform = `translateY(${-sm(0.02, 0.25, p) * 60}px)`;
    cue.style.opacity = String(1 - sm(0, 0.05, p));
    beats(bs, p);
  };
  set(0);
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (s) => set(s.progress) });
}

/* 2. statement: words light up as you read */
function statement() {
  const p = $('.statement__text');
  const html = p.innerHTML.replace(/<em>(.*?)<\/em>/g, (m, t) => t.split(' ').map((w) => `\u0001${w}`).join(' '));
  p.innerHTML = html.split(/(\s+)/).map((w) => (/^\s+$/.test(w) ? w : w.startsWith('\u0001') ? `<em class="w">${w.slice(1)}</em>` : `<span class="w">${w}</span>`)).join('');
  const ws = $$('.w', p);
  ScrollTrigger.create({ trigger: p, start: 'top 80%', end: 'bottom 45%', scrub: true, onUpdate: (s) => ws.forEach((w, i) => { w.style.opacity = i / ws.length < s.progress * 1.05 ? 1 : 0.14; }) });
  if (REDUCED) ws.forEach((w) => { w.style.opacity = 1; });
}

/* 3. strawberry track: vertical scroll drives a horizontal row */
function berry() {
  const pin = $('.berry__pin'), track = $('.track'), bar = $('.berry__bar i');
  const dist = () => Math.max(0, track.scrollWidth - window.innerWidth + 48);
  gsap.to(track, {
    x: () => -dist(), ease: 'none',
    scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1, onUpdate: (s) => { bar.style.transform = `scaleX(${s.progress})`; } },
  });
  $$('.dish__img img').forEach((img) => gsap.fromTo(img, { scale: 1.18 }, { scale: 1.04, ease: 'none', scrollTrigger: { trigger: pin, start: 'top top', end: () => '+=' + dist(), scrub: true } }));
}

/* 4. christmas: chocolate → cashews → oven */
function xmas() {
  const sec = $('[data-xmas]');
  const seq = createSequence([$('.xmas__frame canvas', sec), $('.xmas__bg', sec)], 'assets/seq/xmas', 96);
  const bs = $$('.xbeat', sec);
  const set = (p) => { seq.draw(Math.min(1, p / 0.9) * (91 / 95)); beats(bs, p); };
  set(0);
  ScrollTrigger.create({ trigger: sec, start: 'top top', end: 'bottom bottom', onUpdate: (s) => set(s.progress) });
}

/* 6. reels: play only while on screen */
function reels() {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
  }), { threshold: 0.35 });
  $$('.reel video').forEach((v) => io.observe(v));
}

function reveals() {
  $$('.sechead, .berry__head > *, .make .eyebrow, .make .h2, .cats li, .reels__head > *, .hamper__copy > *, .outlets .eyebrow, .outlets .h2, .outlets .muted, .areas li, .order, .stats li').forEach((el) => el.classList.add('rv'));
  ScrollTrigger.batch('.rv', { start: 'top 90%', onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.06, overwrite: true }) });
}

async function boot() {
  const bar = $('.loader__bar i');
  const progress = (p) => { if (bar) bar.style.width = Math.round(p * 100) + '%'; };
  hero(); statement(); berry(); xmas(); reels();
  let scene = null;
  try { scene = await createScene($('#gl'), progress); window.__scene = scene; } catch (e) { console.warn('3D unavailable', e); }
  progress(1);
  setTimeout(() => {
    $('.loader').classList.add('done');
    document.documentElement.classList.add('ready');
    const tl = gsap.timeline();
    if (scene) tl.to(scene, { intro: 1, duration: 2, ease: 'power3.out' }, 0);
    tl.from('.hero__intro > *', { y: 40, opacity: 0, duration: 1.2, ease: 'power3.out', stagger: 0.1 }, 0.2);
    reveals();
    ScrollTrigger.refresh();
    scene?.measure();
  }, 300);
  window.addEventListener('load', () => ScrollTrigger.refresh());
}
boot();
