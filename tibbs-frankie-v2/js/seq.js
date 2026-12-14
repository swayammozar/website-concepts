// Image-sequence player for scroll scrubbing (works from file://, unlike fetch-based video seeking).
export function createSequence(canvases, dir, count, { ext = 'webp', layout = null } = {}) {
  const list = [].concat(canvases).filter(Boolean);
  const frames = new Array(count);
  let cur = -1, want = 0;
  const pad = (i) => String(i + 1).padStart(3, '0');
  const load = (i) => new Promise((res) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => { frames[i] = im; if (i === want || cur < 0) draw(want, true); res(); };
    im.onerror = res;
    im.src = `${dir}/${pad(i)}.${ext}`;
  });
  // first frame, then every 4th, then the rest: scrubbing is usable early
  (async () => {
    await load(0);
    const order = [];
    for (let s of [4, 2, 1]) for (let i = 0; i < count; i += s) if (!order.includes(i) && i) order.push(i);
    for (let i = 0; i < order.length; i += 6) await Promise.all(order.slice(i, i + 6).map(load));
  })();

  function nearest(i) {
    for (let d = 0; d < count; d++) { if (frames[i - d]) return i - d; if (frames[i + d]) return i + d; }
    return -1;
  }
  function fit(c) {
    const r = c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio, 2);
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; return true; }
    return false;
  }
  function draw(i, force = false) {
    want = Math.max(0, Math.min(count - 1, Math.round(i)));
    const j = nearest(want);
    if (j < 0 || (j === cur && !force)) return;
    cur = j;
    const im = frames[j];
    for (const c of list) {
      fit(c);
      const x = c.getContext('2d');
      if (layout) { layout(x, im, c.width, c.height); continue; }
      const s = Math.max(c.width / im.naturalWidth, c.height / im.naturalHeight);
      const w = im.naturalWidth * s, h = im.naturalHeight * s;
      x.drawImage(im, (c.width - w) / 2, (c.height - h) / 2, w, h);
    }
  }
  window.addEventListener('resize', () => draw(want, true));
  return { draw: (p) => draw(p * (count - 1)), redraw: () => draw(want, true) };
}
