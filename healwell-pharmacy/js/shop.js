// Shop UI: catalogue, cart drawer, product modal, checkout, order tracking.
import { createCart, validPincode, buildWhatsAppText, orderId, inr } from './cart.js';
import { throwToCart } from './fly.js';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

const S = window.STORE;
// Public demo: set demoOnly in config.js so no order, call or message ever leaves the page.
const DEMO = !!S.demoOnly;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const imgOf = (p) => `assets/products/${p.id}.webp`;
const offOf = (p) => Math.round((1 - p.price / p.mrp) * 100);
const byId = new Map(S.products.map((p) => [p.id, p]));
const catLabel = (id) => S.categories.find((c) => c.id === id)?.label || '';
const ORDER_KEY = 'hw.order', ADDR_KEY = 'hw.addr';
const store = (() => { try { return window.localStorage; } catch { return null; } })();
const readJSON = (k) => { try { return JSON.parse(store?.getItem(k) || 'null'); } catch { return null; } };
const writeJSON = (k, v) => { try { store?.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };

export const cart = createCart(S.products, S);
let lenis = null;
const state = { cat: 'all', q: '', sort: 'pop', rxOnly: false, rxFiles: [] };

/* ---------------- store details into the page ---------------- */
function fillStore() {
  const c = S.colors || {};
  const root = document.documentElement.style;
  if (c.brand) root.setProperty('--brand', c.brand);
  if (c.brandDeep) root.setProperty('--brand-deep', c.brandDeep);
  if (c.accent) root.setProperty('--accent', c.accent);
  if (c.paper) root.setProperty('--paper', c.paper);
  const vals = {
    name: S.name, suffix: S.suffix, tagline: S.tagline, phone: S.phone, email: S.email, address: S.address,
    hours: S.hours, license: S.license, pharmacist: S.pharmacist, minutes: S.deliveryMinutes,
    free: inr(S.freeDeliveryAbove), areas: S.areas || 'your area', pincodes: S.pincodes.join(', '),
  };
  $$('[data-store]').forEach((el) => { const v = vals[el.dataset.store]; if (v != null) el.textContent = v; });
  const hrefs = { tel: 'tel:' + S.phone.replace(/[^\d+]/g, ''), wa: 'https://wa.me/' + S.whatsapp, mail: 'mailto:' + S.email };
  $$('[data-store-href]').forEach((el) => {
    if (DEMO) { el.href = '#'; el.removeAttribute('target'); el.addEventListener('click', (e) => { e.preventDefault(); toast('This is a demo store, so there is no real contact.'); }); }
    else el.href = hrefs[el.dataset.storeHref];
  });
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
  document.title = `${S.name} ${S.suffix} — Medicines delivered in ${S.deliveryMinutes} minutes`;
}

/* ---------------- catalogue ---------------- */
function renderCats() {
  $('.cats__grid').innerHTML = S.categories.map((c) => {
    const items = S.products.filter((p) => p.category === c.id);
    const hero = items.find((p) => p.type !== 'strip') || items[0];
    return `<button class="cat rv" data-cat="${c.id}"><div><b>${esc(c.label)}</b><br><span>${items.length} products</span></div>${hero ? `<img src="${imgOf(hero)}" alt="" loading="lazy">` : ''}</button>`;
  }).join('');
  $('.chips').innerHTML = [{ id: 'all', label: 'All' }, ...S.categories].map((c) => `<button class="chip" role="tab" data-chip="${c.id}" aria-selected="${state.cat === c.id}">${esc(c.label)}</button>`).join('');
  $('.foot__cats').innerHTML = S.categories.map((c) => `<li><button data-cat="${c.id}">${esc(c.label)}</button></li>`).join('');
}

function actHTML(p) {
  const q = cart.qtyOf(p.id);
  if (!q) return `<button class="add" data-add="${p.id}" aria-label="Add ${esc(p.name)} to cart">Add</button>`;
  return `<div class="qty" role="group" aria-label="Quantity of ${esc(p.name)}"><button data-dec="${p.id}" aria-label="Remove one">−</button><span>${q}</span><button data-inc="${p.id}" aria-label="Add one">+</button></div>`;
}

function filtered() {
  const q = state.q.trim().toLowerCase();
  let list = S.products.filter((p) => (state.cat === 'all' || p.category === state.cat) &&
    (!q || [p.name, p.generic, p.maker, catLabel(p.category), p.strength].join(' ').toLowerCase().includes(q)));
  if (state.sort === 'low') list = [...list].sort((a, b) => a.price - b.price);
  if (state.sort === 'high') list = [...list].sort((a, b) => b.price - a.price);
  if (state.sort === 'off') list = [...list].sort((a, b) => offOf(b) - offOf(a));
  return list;
}

function renderGrid() {
  const list = filtered();
  $('.grid').innerHTML = list.map((p) => `
    <article class="card">
      <button class="card__img" data-open="${p.id}" aria-label="View ${esc(p.name)}">
        <img src="${imgOf(p)}" alt="${esc(p.name)} — ${esc(p.pack)}" loading="lazy" width="600" height="600">
        ${p.rx ? '<span class="badge badge--rx" title="Prescription required">Rx</span>' : ''}
        ${offOf(p) >= 5 ? `<span class="badge badge--off">${offOf(p)}% off</span>` : ''}
      </button>
      <div class="card__body">
        <span class="card__maker">${esc(p.maker)}</span>
        <button class="card__name" data-open="${p.id}">${esc(p.name)}</button>
        <span class="card__pack">${esc(p.pack)}</span>
        <div class="card__foot">
          <div class="price"><b>${inr(p.price)}</b><s>MRP ${inr(p.mrp)}</s></div>
          <div class="card__act" data-act-for="${p.id}">${actHTML(p)}</div>
        </div>
      </div>
    </article>`).join('');
  const label = state.cat === 'all' ? 'all categories' : catLabel(state.cat);
  $('.shop__count').textContent = `${list.length} product${list.length === 1 ? '' : 's'} in ${label}${state.q ? ` matching “${state.q}”` : ''}`;
  $('.shop__empty').hidden = list.length > 0;
  $$('.chip').forEach((c) => c.setAttribute('aria-selected', String(c.dataset.chip === state.cat)));
  window.ScrollTrigger?.refresh();
}

function refreshActs() {
  $$('[data-act-for]').forEach((el) => { el.innerHTML = actHTML(byId.get(el.dataset.actFor)); });
  const pd = $('#product .pd__qty');
  if (pd) pd.innerHTML = pdActHTML(byId.get(pd.dataset.id));
}

/* ---------------- layers (modals / drawer) ---------------- */
const layers = [];
function openLayer(id) {
  const el = document.getElementById(id);
  if (!el.hidden) return;
  el.hidden = false;
  layers.push({ el, ret: document.activeElement });
  document.body.style.overflow = 'hidden';
  lenis?.stop();
  requestAnimationFrame(() => (el.querySelector('input:not([type=hidden]),button:not(.modal__x):not([data-close])') || el.querySelector('[data-close]'))?.focus({ preventScroll: true }));
}
function closeLayer(el = layers.at(-1)?.el) {
  if (!el) return;
  const i = layers.findIndex((l) => l.el === el);
  if (i < 0) return;
  const [{ ret }] = layers.splice(i, 1);
  el.hidden = true;
  if (!layers.length) { document.body.style.overflow = ''; lenis?.start(); }
  ret?.focus?.({ preventScroll: true });
}

/* ---------------- toast ---------------- */
let toastT;
function toast(html) {
  const t = $('.toast');
  t.innerHTML = html;
  t.classList.add('show');
  clearTimeout(toastT);
  toastT = setTimeout(() => t.classList.remove('show'), 2600);
}

/* ---------------- product modal ---------------- */
function pdActHTML(p) {
  const q = cart.qtyOf(p.id);
  return q
    ? `<div class="qty"><button data-dec="${p.id}" aria-label="Remove one">−</button><span>${q}</span><button data-inc="${p.id}" aria-label="Add one">+</button></div><button class="btn btn--dark" data-act="cart">Go to cart</button>`
    : `<button class="btn btn--brand btn--block" data-add="${p.id}">Add to cart · ${inr(p.price)}</button>`;
}
function openProduct(id) {
  const p = byId.get(id);
  if (!p) return;
  $('#product .pd').innerHTML = `
    <div class="pd__img"><img src="${imgOf(p)}" alt="${esc(p.name)}"></div>
    <div class="pd__body">
      <span class="pd__meta">${esc(p.maker)} · ${esc(catLabel(p.category))}</span>
      <h3 id="pd-name">${esc(p.name)}</h3>
      <span class="pd__meta">${esc(p.pack)}</span>
      <div class="pd__price"><b>${inr(p.price)}</b><s>MRP ${inr(p.mrp)}</s><em>${offOf(p)}% off</em></div>
      ${p.rx ? `<div class="note"><svg><use href="#i-rx"/></svg><span><b>Prescription required.</b> You'll be asked to upload a valid prescription at checkout. Our pharmacist verifies it before dispatch.</span></div>` : ''}
      <p class="pd__desc">${esc(p.desc)}</p>
      <dl class="pd__dl"><dt>Contains</dt><dd>${esc(p.generic)}</dd><dt>Strength</dt><dd>${esc(p.strength)}</dd><dt>Pack</dt><dd>${esc(p.pack)}</dd><dt>Delivery</dt><dd>In ${S.deliveryMinutes} min · free above ${inr(S.freeDeliveryAbove)}</dd></dl>
      <div class="pd__actions pd__qty" data-id="${p.id}">${pdActHTML(p)}</div>
    </div>`;
  openLayer('product');
}

/* ---------------- cart drawer ---------------- */
function renderCart() {
  const n = cart.count();
  $$('.cartbtn__n').forEach((el) => { el.textContent = n; });
  const body = $('#cart .drawer__body'), foot = $('#cart .drawer__foot');
  if (!n) {
    body.innerHTML = `<div class="empty"><svg><use href="#i-bag"/></svg><p><b>Your cart is empty.</b><br>Add medicines from the store, or order with just a prescription.</p><button class="btn btn--ghost" data-act="rx-only"><svg><use href="#i-upload"/></svg> Upload prescription</button></div>`;
    foot.innerHTML = '';
    return;
  }
  body.innerHTML = cart.items().map((p) => `
    <div class="line">
      <img src="${imgOf(p)}" alt="">
      <div><b>${esc(p.name)}</b><small>${esc(p.pack)}</small>${p.rx ? ' <span class="rx">Rx</span>' : ''}</div>
      <div class="line__r"><b>${inr(p.price * p.qty)}</b><div class="qty"><button data-dec="${p.id}" aria-label="Remove one ${esc(p.name)}">−</button><span>${p.qty}</span><button data-inc="${p.id}" aria-label="Add one ${esc(p.name)}">+</button></div><button class="rm" data-rm="${p.id}">Remove</button></div>
    </div>`).join('');
  const t = cart.totals();
  const left = S.freeDeliveryAbove - t.subtotal;
  foot.innerHTML = `
    <div class="free">${left > 0 ? `Add <b>${inr(left)}</b> more for free delivery` : '<b>You’ve unlocked free delivery</b>'}<div class="free__bar"><i style="width:${Math.min(100, (t.subtotal / S.freeDeliveryAbove) * 100)}%"></i></div></div>
    ${cart.needsRx() ? `<div class="note"><svg><use href="#i-rx"/></svg><span>Your cart has prescription medicines. Keep a photo of the prescription ready for checkout.</span></div>` : ''}
    <div class="tot"><div><span>Item total (MRP)</span><span>${inr(t.mrp)}</span></div><div class="sv"><span>Discount</span><span>− ${inr(t.savings)}</span></div><div><span>Delivery</span><span>${t.delivery ? inr(t.delivery) : 'Free'}</span></div><div class="gt"><span>To pay</span><span>${inr(t.total)}</span></div></div>
    <button class="btn btn--brand btn--block" data-act="checkout">Checkout · ${inr(t.total)}</button>`;
}

/* ---------------- checkout ---------------- */
function slotOptions() {
  const now = new Date();
  const eta = new Date(now.getTime() + S.deliveryMinutes * 60000);
  const hhmm = (d) => d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  return [
    { v: `Express · ${S.deliveryMinutes} min`, b: `Express · ${S.deliveryMinutes} min`, s: `Arrives by ${hhmm(eta)}` },
    { v: 'Today · 6–9 pm', b: 'Today evening', s: '6 pm – 9 pm' },
    { v: 'Tomorrow · 9 am–12 pm', b: 'Tomorrow morning', s: '9 am – 12 pm' },
  ];
}
function needsRx() { return state.rxOnly || cart.needsRx(); }

function renderCheckout() {
  const form = $('#checkout form');
  $('.slots', form).innerHTML = slotOptions().map((o, i) => `<label class="slot"><input type="radio" name="slot" value="${esc(o.v)}" ${i === 0 ? 'checked' : ''}><span><b>${esc(o.b)}</b><small>${esc(o.s)}</small></span></label>`).join('');
  const rx = needsRx();
  $('.co__rx', form).hidden = !rx;
  $('.co__paynum', form).textContent = rx ? '4' : '3';
  $('.co__rxnote', form).textContent = cart.needsRx()
    ? 'Your cart has prescription (Rx) medicines. Upload a clear photo of a valid prescription. Our pharmacist checks it before packing.'
    : 'Upload your prescription and we’ll pack everything on it. Our pharmacist will call to confirm items and price before dispatch.';
  renderRxPreview();
  renderSummary();
  $('.co__err', form).textContent = '';
  $$('.invalid', form).forEach((el) => el.classList.remove('invalid'));
}
function renderSummary() {
  const sum = $('#checkout .co__sum');
  const items = cart.items();
  const t = cart.totals();
  sum.innerHTML = `
    <h4>Order summary</h4>
    <div class="co__items">${items.length ? items.map((p) => `<div class="co__item"><img src="${imgOf(p)}" alt=""><div>${esc(p.name)}<small>${p.qty} × ${inr(p.price)}</small></div><b>${inr(p.qty * p.price)}</b></div>`).join('') : ''}
      ${state.rxOnly ? `<div class="co__item"><span style="width:44px;height:44px;border-radius:8px;background:#E2EFE8;display:grid;place-items:center;color:var(--brand)"><svg><use href="#i-rx"/></svg></span><div>Medicines on your prescription<small>Price confirmed by phone</small></div><b>—</b></div>` : ''}</div>
    ${state.rxOnly && !items.length ? `<div class="tot"><div><span>Delivery</span><span>Free above ${inr(S.freeDeliveryAbove)}</span></div><div class="gt"><span>To pay</span><span>Confirmed on call</span></div></div>` : `<div class="tot"><div><span>Item total</span><span>${inr(t.subtotal)}</span></div>${t.savings ? `<div class="sv"><span>You save</span><span>${inr(t.savings)}</span></div>` : ''}<div><span>Delivery</span><span>${t.delivery ? inr(t.delivery) : 'Free'}</span></div><div class="gt"><span>To pay${state.rxOnly ? ' now' : ''}</span><span>${inr(t.total)}${state.rxOnly ? '+' : ''}</span></div></div>`}
    <button type="submit" class="btn btn--brand btn--block wa"><svg><use href="#i-wa"/></svg> Place order on WhatsApp</button>
    <p class="co__fine">WhatsApp opens with your order ready to send to ${esc(S.name)}. Nothing is charged online — pay by cash or UPI on delivery.</p>`;
}
function renderRxPreview() {
  const box = $('#checkout .upload__preview');
  $('#checkout .upload').classList.toggle('has', state.rxFiles.length > 0);
  box.innerHTML = state.rxFiles.map((f, i) => `<figure>${f.url ? `<img src="${f.url}" alt="Prescription ${i + 1}">` : esc(f.name)}</figure>`).join('');
}

function openCheckout(rxOnly) {
  state.rxOnly = !!rxOnly;
  if (!state.rxOnly && !cart.count()) return;
  const form = $('#checkout form');
  const saved = readJSON(ADDR_KEY);
  if (saved) for (const k of ['name', 'phone', 'address', 'pincode', 'landmark']) if (form[k] && !form[k].value) form[k].value = saved[k] || '';
  renderCheckout();
  pinMessage(form.pincode.value, $('.co__pinmsg', form), true);
  closeLayer(document.getElementById('cart'));
  openLayer('checkout');
}

function pinMessage(pin, el, quiet) {
  const r = validPincode(pin, S.pincodes);
  if (!pin && quiet) { el.textContent = ''; el.className = el.className.replace(/ (ok|bad)/g, ''); return r; }
  el.classList.remove('ok', 'bad');
  if (r === 'ok') { el.textContent = `✓ We deliver to ${pin.trim()} — in about ${S.deliveryMinutes} minutes.`; el.classList.add('ok'); }
  else if (r === 'format') { el.textContent = 'Enter a valid 6-digit pincode.'; el.classList.add('bad'); }
  else { el.textContent = `Sorry, we don’t deliver to ${pin.trim()} yet. We cover ${S.areas || 'nearby areas'}.`; el.classList.add('bad'); }
  return r;
}

function submitCheckout(e) {
  e.preventDefault();
  const form = e.target;
  const err = $('.co__err', form);
  $$('.invalid', form).forEach((el) => el.classList.remove('invalid'));
  const bad = [];
  const v = (n) => form[n].value.trim();
  const phone = v('phone').replace(/[\s-]/g, '').replace(/^(\+?91)/, '');
  if (!v('name')) bad.push(['name', 'your name']);
  if (!/^[6-9]\d{9}$/.test(phone)) bad.push(['phone', 'a 10-digit mobile number']);
  if (v('address').length < 8) bad.push(['address', 'your full address']);
  const pr = pinMessage(v('pincode'), $('.co__pinmsg', form));
  if (pr !== 'ok') bad.push(['pincode', pr === 'area' ? 'a pincode we deliver to' : 'a valid pincode']);
  if (needsRx() && !state.rxFiles.length) { bad.push(['rx', 'a photo of your prescription']); $('#checkout .upload__box').classList.add('invalid'); }
  if (!state.rxOnly && !cart.count()) bad.push(['', 'at least one product']);
  if (bad.length) {
    bad.forEach(([n]) => n && n !== 'rx' && form[n].classList.add('invalid'));
    err.textContent = 'Please add ' + bad.map((b) => b[1]).join(', ') + '.';
    const first = bad[0][0];
    (first === 'rx' ? $('#checkout .upload input') : form[first])?.focus();
    return;
  }
  const addr = { name: v('name'), phone, address: v('address'), pincode: v('pincode'), landmark: v('landmark') };
  writeJSON(ADDR_KEY, addr);
  const order = {
    id: orderId(), at: Date.now(), store: `${S.name} ${S.suffix}`,
    name: addr.name, phone: addr.phone,
    address: addr.address + (addr.landmark ? ` (near ${addr.landmark})` : ''), pincode: addr.pincode,
    slot: form.slot.value, pay: form.pay.value,
    lines: cart.items().map((p) => ({ id: p.id, name: `${p.name} (${p.pack})`, qty: p.qty, price: p.price })),
    totals: cart.totals(), rx: needsRx(), rxOnly: state.rxOnly,
  };
  if (order.rxOnly && !order.lines.length) order.lines.push({ name: 'Medicines as per attached prescription', qty: 1, price: 0 });
  writeJSON(ORDER_KEY, order);
  const url = `https://wa.me/${S.whatsapp}?text=${encodeURIComponent(buildWhatsAppText(order))}`;
  if (DEMO) toast('Demo store: your order was <b>not sent</b> anywhere.');
  else window.open(url, '_blank', 'noopener');
  cart.clear();
  state.rxFiles.forEach((f) => f.url && URL.revokeObjectURL(f.url));
  state.rxFiles = [];
  form.rx.value = '';
  closeLayer(document.getElementById('checkout'));
  openTracking();
}

/* ---------------- tracking ---------------- */
// Real-world offsets (minutes) shown to the customer; the demo plays them back quickly.
const STEPS = [
  { b: 'Order placed', s: 'We’ve got your order.', min: 0 },
  { b: 'Verified by pharmacist', s: 'Prescription and doses checked.', min: 4 },
  { b: 'Packed & sealed', s: 'Tamper-proof bag, bill inside.', min: 10 },
  { b: 'Out for delivery', s: 'Our rider is on the way.', min: 18 },
  { b: 'Delivered', s: 'Pay by cash or UPI at the door.', min: null },
];
const DEMO_SECONDS = [0, 8, 18, 30, 50];
let trackTimer;
function renderTracking() {
  const o = readJSON(ORDER_KEY);
  const box = $('#track .tr');
  if (!o) { box.innerHTML = '<p class="empty">No recent orders.</p>'; return; }
  const total = S.deliveryMinutes;
  const elapsed = (Date.now() - o.at) / 1000;
  let cur = DEMO_SECONDS.findLastIndex ? DEMO_SECONDS.findLastIndex((s) => elapsed >= s) : DEMO_SECONDS.filter((s) => elapsed >= s).length - 1;
  const express = /Express/.test(o.slot);
  if (!express) cur = Math.min(cur, 1);
  const tm = (m) => new Date(o.at + m * 60000).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const eta = express ? tm(total) : o.slot.split('·')[1]?.trim() || o.slot;
  const done = cur >= STEPS.length - 1;
  box.innerHTML = `
    <div class="tr__top"><div><h3 id="tr-h">${done ? 'Delivered. Get well soon!' : 'Your order is on its way'}</h3><span class="tr__id">Order ${o.id} · ${esc(o.slot)}</span></div>
      <div class="tr__eta"><small>${done ? 'Delivered' : 'Arriving'}</small><b>${esc(eta)}</b></div></div>
    <ol class="tl">${STEPS.map((s, i) => `<li class="${i <= cur || done ? 'done' : i === cur + 1 ? 'now' : ''}"><i></i><div><b>${s.b}</b><small>${s.s}</small></div><time>${i <= cur ? tm(s.min ?? total) : ''}</time></li>`).join('')}</ol>
    <div class="tr__box"><div><span>Deliver to</span><b>${esc(o.name)}</b></div><div><span></span><span style="text-align:right">${esc(o.address)}, ${esc(o.pincode)}</span></div><div><span>Payment</span><b>${esc(o.pay)} · ${o.rxOnly ? 'confirmed by phone' : inr(o.totals.total)}</b></div></div>
    ${DEMO ? '' : `<div class="tr__actions"><a class="btn btn--brand wa" href="https://wa.me/${S.whatsapp}?text=${encodeURIComponent('Hi, about my order ' + o.id)}" target="_blank" rel="noopener"><svg><use href="#i-wa"/></svg> Chat about this order</a><a class="btn btn--ghost" href="tel:${S.phone.replace(/[^\d+]/g, '')}">Call the store</a></div>`}
    <p class="tr__demo">Demo: the status updates on its own so you can see the full journey. In a live setup the store updates it.</p>`;
}
function openTracking() {
  renderTracking();
  openLayer('track');
  clearInterval(trackTimer);
  trackTimer = setInterval(() => { if ($('#track').hidden) clearInterval(trackTimer); else renderTracking(); }, 1000);
}
function refreshTrackLink() {
  const o = readJSON(ORDER_KEY);
  $$('[data-act="track"]').forEach((b) => { b.hidden = !(o && Date.now() - o.at < 864e5); });
}

/* ---------------- events ---------------- */
function bump() { const b = $('.cartbtn'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }

export function initShop(lenisRef) {
  lenis = lenisRef;
  fillStore();
  renderCats();
  renderGrid();
  renderCart();
  refreshTrackLink();

  cart.onChange(() => { renderCart(); refreshActs(); if (!$('#checkout').hidden) renderSummary(); });

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-add],[data-inc],[data-dec],[data-rm],[data-open],[data-act],[data-close],[data-cat],[data-chip]');
    if (!t) return;
    const d = t.dataset;
    if (d.add) {
      const p = byId.get(d.add);
      const img = t.closest('.card')?.querySelector('.card__img img') || t.closest('.pd')?.querySelector('.pd__img img');
      const flew = !REDUCED && throwToCart(p, img);
      cart.add(d.add);
      if (!flew) bump();
      toast(`Added <b>${esc(p.name)}</b> <button data-act="cart">View cart</button>`);
    } else if (d.inc) cart.add(d.inc);
    else if (d.dec) cart.setQty(d.dec, cart.qtyOf(d.dec) - 1);
    else if (d.rm) cart.remove(d.rm);
    else if (d.open) openProduct(d.open);
    else if (d.close !== undefined) closeLayer(t.closest('.modal,.drawer'));
    else if (d.cat || d.chip) {
      state.cat = d.cat || d.chip;
      renderGrid();
      if (d.cat) lenis ? lenis.scrollTo('#shop', { offset: -80 }) : $('#shop').scrollIntoView();
    } else if (d.act) {
      e.preventDefault();
      if (d.act === 'cart') { $$('.modal:not([hidden])').forEach((m) => closeLayer(m)); $('.toast').classList.remove('show'); openLayer('cart'); }
      if (d.act === 'checkout') openCheckout(false);
      if (d.act === 'rx-only') { $$('.modal:not([hidden]),.drawer:not([hidden])').forEach((m) => closeLayer(m)); openCheckout(true); }
      if (d.act === 'track') openTracking();
      if (d.act === 'focus-search') { (lenis ? lenis.scrollTo('#shop', { offset: -80 }) : $('#shop').scrollIntoView()); setTimeout(() => $('#q').focus({ preventScroll: true }), 700); }
    }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && layers.length) closeLayer(); });

  let qt;
  $('#q').addEventListener('input', (e) => { clearTimeout(qt); qt = setTimeout(() => { state.q = e.target.value; renderGrid(); }, 120); });
  $('#sort').addEventListener('change', (e) => { state.sort = e.target.value; renderGrid(); });

  // hero pincode check
  const pc = $('.pincheck');
  pc.addEventListener('submit', (e) => { e.preventDefault(); pinMessage($('#pin').value, $('.pincheck__msg')); });
  $('#pin').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); if (e.target.value.length === 6) pinMessage(e.target.value, $('.pincheck__msg')); });

  // checkout
  const form = $('#checkout form');
  form.addEventListener('submit', submitCheckout);
  form.pincode.addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6); if (e.target.value.length === 6) pinMessage(e.target.value, $('.co__pinmsg', form)); });
  form.addEventListener('input', (e) => e.target.classList?.remove('invalid'));
  form.rx.addEventListener('change', (e) => {
    const files = [...e.target.files].slice(0, 4);
    state.rxFiles.forEach((f) => f.url && URL.revokeObjectURL(f.url));
    state.rxFiles = files.map((f) => ({ name: f.name, url: f.type.startsWith('image/') ? URL.createObjectURL(f) : null }));
    $('#checkout .upload__box').classList.remove('invalid');
    renderRxPreview();
  });
  form.rx.multiple = true;

  window.addEventListener('scroll', () => $('.nav').classList.toggle('scrolled', window.scrollY > 10), { passive: true });
}
