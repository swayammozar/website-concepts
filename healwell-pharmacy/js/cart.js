// Cart + order helpers. Pure logic, no DOM, so it can be tested in node.
export const MAX_QTY = 10;
const KEY = 'hw.cart';

const safeStore = () => {
  try { return globalThis.localStorage; } catch { return null; }
};

export function createCart(products, cfg, storage = safeStore()) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const listeners = [];
  let lines = [];

  try {
    const raw = storage?.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      lines = parsed
        .filter((l) => l && byId.has(l.id))
        .map((l) => ({ id: l.id, qty: clamp(l.qty) }));
    }
  } catch { lines = []; }

  function clamp(n) { n = Math.floor(Number(n) || 0); return Math.max(0, Math.min(MAX_QTY, n)); }
  function save() {
    try { storage?.setItem(KEY, JSON.stringify(lines)); } catch { /* private mode */ }
    listeners.forEach((fn) => fn(api));
  }

  const api = {
    items: () => lines.map((l) => ({ ...byId.get(l.id), qty: l.qty })),
    qtyOf: (id) => lines.find((l) => l.id === id)?.qty || 0,
    add(id, n = 1) {
      if (!byId.has(id)) return;
      const l = lines.find((x) => x.id === id);
      if (l) l.qty = clamp(l.qty + n); else lines.push({ id, qty: clamp(n) });
      lines = lines.filter((x) => x.qty > 0);
      save();
    },
    setQty(id, n) {
      const l = lines.find((x) => x.id === id);
      if (!l) return;
      l.qty = clamp(n);
      lines = lines.filter((x) => x.qty > 0);
      save();
    },
    remove(id) { lines = lines.filter((x) => x.id !== id); save(); },
    clear() { lines = []; save(); },
    count: () => lines.reduce((s, l) => s + l.qty, 0),
    needsRx: () => lines.some((l) => byId.get(l.id).rx),
    totals() {
      let mrp = 0, subtotal = 0;
      for (const l of lines) { const p = byId.get(l.id); mrp += p.mrp * l.qty; subtotal += p.price * l.qty; }
      const delivery = subtotal === 0 || subtotal >= cfg.freeDeliveryAbove ? 0 : cfg.deliveryFee;
      return { mrp, subtotal, savings: mrp - subtotal, delivery, total: subtotal + delivery };
    },
    onChange(fn) { listeners.push(fn); },
  };
  return api;
}

export function validPincode(pin, list) {
  const p = String(pin || '').trim();
  if (!/^\d{6}$/.test(p)) return 'format';
  return list.includes(p) ? 'ok' : 'area';
}

export function orderId() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = 'HW';
  for (let i = 0; i < 6; i++) s += abc[Math.floor(Math.random() * abc.length)];
  return s;
}

export const inr = (n) => '₹' + Number(n).toLocaleString('en-IN');

export function buildWhatsAppText(o) {
  const out = [
    `*New order ${o.id}* — ${o.store}`,
    '',
    ...o.lines.map((l) => (l.price ? `• ${l.qty} × ${l.name} — ${inr(l.price * l.qty)}` : `• ${l.name}`)),
    '',
    ...(o.totals.subtotal
      ? [
        `Items: ${inr(o.totals.subtotal)}`,
        `Delivery: ${o.totals.delivery ? inr(o.totals.delivery) : 'Free'}`,
        `*Total: ${inr(o.totals.total)}*` + (o.totals.savings ? ` (you save ${inr(o.totals.savings)})` : ''),
      ]
      : []),
    ...(o.rxOnly ? ['Prescription items: please confirm the price with me on a call.'] : []),
    '',
    `Name: ${o.name}`,
    `Phone: ${o.phone}`,
    `Address: ${o.address}`,
    `Pincode: ${o.pincode}`,
    `Delivery: ${o.slot}`,
    `Payment: ${o.pay}`,
  ];
  if (o.rx) out.push('', 'Prescription: attached on the website — I will also send the photo in this chat.');
  return out.join('\n');
}
