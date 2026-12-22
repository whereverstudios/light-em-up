// Close-up "bench" of each light system: fascia, siding and a run of fixtures you can paint by dragging.
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const hue = (h, l = .55) => { const f = n => { const k = (n + h * 12) % 12; return 255 * (l - Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
export function bench(cv, kind, getLook, reduce) {
  const x = cv.getContext('2d'); let W, H, D, n, L = [], bg, vis = false, raf = 0, ptr = null, t0 = performance.now();
  function size() {
    D = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; if (!W) return; cv.width = W * D; cv.height = H * D; const sp = kind === 'c9' ? 74 : kind === 'ever' ? 62 : 104; n = Math.max(4, Math.round(W / sp));
    L = Array.from({ length: n }, (_, i) => ({ x: (i + .5) * W / n, o: null, a: 1 }));
    bg = document.createElement('canvas'); bg.width = cv.width; bg.height = cv.height; const b = bg.getContext('2d'); b.scale(D, D);
    const wall = b.createLinearGradient(0, 0, 0, H); wall.addColorStop(0, '#0d0f16'); wall.addColorStop(1, '#07090e'); b.fillStyle = wall; b.fillRect(0, 0, W, H);
    const bh = 46; for (let y = 86, r = 0; y < H; y += bh, r++) { const g = b.createLinearGradient(0, y, 0, y + bh); g.addColorStop(0, '#05070b'); g.addColorStop(.12, '#1b1d26'); g.addColorStop(.9, '#12141b'); g.addColorStop(1, '#030407'); b.fillStyle = g; b.fillRect(0, y, W, bh); b.globalAlpha = .06; b.fillStyle = '#fff'; for (let k = 0; k < W / 26; k++) b.fillRect(((k * 137 + r * 71) % W), y + 6 + (k * 53 % (bh - 12)), 40 + (k * 29 % 90), 1); b.globalAlpha = 1; }
  }
  function draw(now) {
    const t = reduce ? 0 : (now - t0) / 1000, pal = getLook().map(hex); x.setTransform(D, 0, 0, D, 0, 0); x.globalCompositeOperation = 'source-over'; x.drawImage(bg, 0, 0, W, H); x.globalCompositeOperation = 'lighter';
    if (ptr) for (const l of L) if (Math.abs(l.x - ptr.x) < W / n * .6) l.o = hue((ptr.x / W * .9 + .02) % 1, .5 + .12 * (1 - ptr.y / H));
    L.forEach((l, i) => {
      const c = l.o || pal[i % pal.length], c2 = l.o ? hue(((ptr ? ptr.x : l.x) / W + .35) % 1, .5) : pal[(i + 1) % pal.length], sp = W / n, warm = kind === 'c9' && i >= n / 2;
      const fl = warm && !reduce ? .95 + .05 * Math.sin(t * 7 + i * 2) : 1; const cone = (col, y, r, sy, a) => { x.save(); x.translate(l.x, y); x.scale(1, sy); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(.25, rgba(col, a * .5)); g.addColorStop(.6, rgba(col, a * .13)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.beginPath(); x.rect(-r, 0, r * 2, r); x.fill(); x.restore(); };
      if (kind === 'ever') { cone(c, 84, sp * 1.7, 4.3, .8); }
      else if (kind === 'govee') { cone(c2, 84, sp * 1.35, 3.1, .66); cone(c, 84, sp * .5, 6.2, .9); }
      else { const by = 118 + Math.sin((i + .5) / n * Math.PI * 4) * 5, g = x.createRadialGradient(l.x, by + 24, 2, l.x, by + 24, sp * 3.4); const k = warm ? [255, 170, 80] : c, cc = warm ? c.map((v, j) => v * .72 + k[j] * .28) : c; g.addColorStop(0, rgba(cc, (warm ? .62 : .8) * fl)); g.addColorStop(.26, rgba(cc, .2 * fl)); g.addColorStop(1, rgba(cc, 0)); x.fillStyle = g; x.fillRect(0, 0, W, H); l.by = by; l.c = cc; l.w = warm; l.f = fl; }
    });
    x.globalCompositeOperation = 'source-over';
    // fascia board
    const f = x.createLinearGradient(0, 0, 0, 84); f.addColorStop(0, '#0b0d12'); f.addColorStop(.75, '#262a33'); f.addColorStop(1, '#11141a'); x.fillStyle = f; x.fillRect(0, 0, W, 78); x.fillStyle = '#e8eef7'; x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= 40; i++) x.lineTo(i * W / 40, 17 + Math.sin(i * 1.3) * 3 + Math.sin(i * .5) * 5); x.lineTo(W, 0); x.fill();
    if (kind === 'ever') { const g = x.createLinearGradient(0, 62, 0, 86); g.addColorStop(0, '#7c838f'); g.addColorStop(.3, '#c9d0da'); g.addColorStop(1, '#3b414b'); x.fillStyle = g; x.fillRect(0, 62, W, 22); x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 81, W, 3); }
    if (kind === 'govee') { x.strokeStyle = '#d6dbe3'; x.lineWidth = 3; x.beginPath(); L.forEach((l, i) => { const s = W / n; x.moveTo(l.x - s / 2, 70); x.quadraticCurveTo(l.x - s / 4, 80, l.x - 18, 72); x.moveTo(l.x + 18, 72); x.quadraticCurveTo(l.x + s / 4, 80, l.x + s / 2, 70); }); x.stroke(); }
    if (kind === 'c9') { x.strokeStyle = '#16402c'; x.lineWidth = 5; x.beginPath(); for (let i = 0; i <= 80; i++) { const u = i / 80; x[i ? 'lineTo' : 'moveTo'](u * W, 88 + Math.sin(u * Math.PI * 4) * 5); } x.stroke(); }
    L.forEach(l => { const c = l.o || pal[L.indexOf(l) % pal.length];
      if (kind === 'ever') { x.fillStyle = '#e9edf3'; x.beginPath(); x.ellipse(l.x, 83, 13, 5, 0, 0, 7); x.fill(); x.fillStyle = rgba(c.map(v => 255 - (255 - v) * .45), 1); x.beginPath(); x.ellipse(l.x, 84, 9, 3.4, 0, 0, 7); x.fill(); }
      else if (kind === 'govee') { x.fillStyle = '#eef1f5'; x.beginPath(); x.roundRect(l.x - 19, 60, 38, 20, 8); x.fill(); x.fillStyle = '#aab1bc'; x.fillRect(l.x - 14, 78, 28, 5); const i = L.indexOf(l), c2 = l.o ? hue((l.x / W + .35) % 1, .5) : pal[(i + 1) % pal.length]; x.fillStyle = rgba(c2.map(v => 255 - (255 - v) * .6), 1); x.beginPath(); x.ellipse(l.x, 84, 14, 4, 0, 0, 7); x.fill(); x.fillStyle = rgba(c.map(v => 255 - (255 - v) * .35), 1); x.beginPath(); x.ellipse(l.x, 84.5, 7, 2.6, 0, 0, 7); x.fill(); }
      else { const s = .86; x.save(); x.translate(l.x, l.by); x.scale(s, s); x.fillStyle = '#1c5238'; x.beginPath(); x.roundRect(-13, -26, 26, 22, 4); x.fill(); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(-13, -20, 26, 2); x.fillRect(-13, -13, 26, 2);
        const g = x.createRadialGradient(0, 18, 2, 0, 18, 44), hot = l.c.map(v => 255 - (255 - v) * (l.w ? .3 : .45)); g.addColorStop(0, rgba(hot, 1)); g.addColorStop(.35, rgba(l.c, 1)); g.addColorStop(1, rgba(l.c.map(v => v * .6), 1)); x.fillStyle = g; x.beginPath(); x.moveTo(-10, -5); x.bezierCurveTo(-24, 2, -27, 20, -20, 34); x.bezierCurveTo(-14, 47, -6, 54, 0, 65); x.bezierCurveTo(6, 54, 14, 47, 20, 34); x.bezierCurveTo(27, 20, 24, 2, 10, -5); x.closePath(); x.fill();
        if (l.w) { x.strokeStyle = `rgba(255,240,205,${l.f})`; x.lineWidth = 2; x.beginPath(); x.moveTo(-6, 0); x.lineTo(-6, 16); x.lineTo(-3, 24); x.lineTo(0, 15); x.lineTo(3, 24); x.lineTo(6, 16); x.lineTo(6, 0); x.stroke(); } else { x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(-10, 14, 3, 10, .2, 0, 7); x.fill(); } x.restore(); } });
    if (kind === 'c9') { x.font = '700 12px Archivo, sans-serif'; x.fillStyle = '#c9d2de'; x.textAlign = 'center'; x.fillText('LED', W * .25, H - 20); x.fillText('Incandescent', W * .75, H - 20); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 1; x.beginPath(); x.moveTo(W / 2, 150 + 60); x.lineTo(W / 2, H - 14); x.stroke(); }
    if (vis && !reduce) raf = requestAnimationFrame(draw);
  }
  const redraw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
  new ResizeObserver(() => { size(); if (W) redraw(); }).observe(cv);
  new IntersectionObserver(([e]) => { vis = e.isIntersecting; vis ? W && redraw() : cancelAnimationFrame(raf); }).observe(cv);
  const mv = e => { const r = cv.getBoundingClientRect(); ptr = { x: e.clientX - r.left, y: e.clientY - r.top }; if (reduce) redraw(); };
  cv.addEventListener('pointermove', mv); cv.addEventListener('pointerdown', mv); cv.addEventListener('pointerleave', () => { ptr = null; });
  return { reset() { L.forEach(l => l.o = null); if (W) redraw(); } };
}
