// "Try it on your house": string lights on any photo. Everything stays in the browser.
import { LOOKS } from './looks.js';
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export function photoTool(root) {
  const $ = s => root.querySelector(s), cv = $('canvas'), x = cv.getContext('2d'), night = $('#pt-night'), size = $('#pt-size'), hint = $('.pt-hint');
  let img = null, strokes = [], cur = null, look = 'classic', demo = true, touched = false, base = null, own = false;
  function mkBase() { base = document.createElement('canvas'); base.width = cv.width; base.height = cv.height; const b = base.getContext('2d'); b.drawImage(img, 0, 0, cv.width, cv.height); const n = night.value / 100; if (n) { b.globalCompositeOperation = 'multiply'; b.fillStyle = `rgb(${255 - 215 * n | 0},${255 - 195 * n | 0},${255 - 140 * n | 0})`; b.fillRect(0, 0, cv.width, cv.height); b.globalCompositeOperation = 'source-over'; } }
  function bulbs() { const out = [], gap = +size.value * cv.width / 1100 * 3.1; for (const s of strokes.concat(cur ? [cur] : [])) { let acc = 0, p = s[0]; if (!p) continue; out.push(p); for (let i = 1; i < s.length; i++) { let q = s[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]); while (acc + d >= gap) { const k = (gap - acc) / d; p = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; out.push(p); d = Math.hypot(q[0] - p[0], q[1] - p[1]); acc = 0; } acc += d; p = q; } } return out; }
  function draw() {
    if (!img) return; x.globalCompositeOperation = 'source-over'; x.drawImage(base, 0, 0); const pal = LOOKS[look].colors.map(hex), B = bulbs(), r = +size.value * cv.width / 1100;
    x.globalCompositeOperation = 'lighter'; B.forEach((p, i) => { const c = pal[i % pal.length], g = x.createRadialGradient(p[0], p[1] + r, 0, p[0], p[1] + r, r * 9); g.addColorStop(0, `rgba(${c},.42)`); g.addColorStop(.3, `rgba(${c},.13)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(p[0] - r * 9, p[1] - r * 8, r * 18, r * 18); });
    x.globalCompositeOperation = 'source-over'; B.forEach((p, i) => { const c = pal[i % pal.length], h = c.map(v => 255 - (255 - v) * .5 | 0); const g = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); g.addColorStop(0, `rgb(${h})`); g.addColorStop(1, `rgb(${c})`); x.fillStyle = g; x.beginPath(); x.moveTo(p[0] - r * .45, p[1] - r * .7); x.bezierCurveTo(p[0] - r * 1.1, p[1], p[0] - r * .7, p[1] + r * .9, p[0], p[1] + r * 1.7); x.bezierCurveTo(p[0] + r * .7, p[1] + r * .9, p[0] + r * 1.1, p[1], p[0] + r * .45, p[1] - r * .7); x.fill(); });
    $('.pt-count').textContent = B.length ? `${B.length} bulbs strung` : '';
  }
  let q = 0; const req = () => { if (!q) q = requestAnimationFrame(() => { q = 0; draw(); }); };
  function load(src, sample) { const im = new Image(); im.onload = () => { img = im; const k = Math.min(1, 1600 / Math.max(im.width, im.height)); cv.width = im.width * k; cv.height = im.height * k; cv.style.aspectRatio = cv.width + '/' + cv.height; strokes = sample ? [[[.217, .513], [.5, .098]].map(([a, b]) => [a * cv.width, b * cv.height])] : []; own = !sample; night.value = sample ? 0 : 62; mkBase(); draw(); hint.hidden = false; hint.textContent = sample ? 'Half done. Drag down the other side of the roof to finish it.' : 'Drag along your roofline to string the lights.'; if (!sample) URL.revokeObjectURL(src); }; im.onerror = () => { hint.hidden = false; hint.textContent = 'That file did not open as a photo. Try a JPG or PNG.'; }; im.src = src; }
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cv.width, (e.clientY - r.top) / r.height * cv.height]; };
  cv.addEventListener('pointerdown', e => { if (!img || e.button > 0) return; cv.setPointerCapture(e.pointerId); cur = [pos(e)]; hint.hidden = true; req(); });
  cv.addEventListener('pointermove', e => { if (!cur) return; const p = pos(e), l = cur[cur.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > cv.width * .008) { cur.push(p); req(); } });
  const up = () => { if (cur) { if (cur.length > 1) cur = smooth(cur); strokes.push(cur); cur = null; req(); } }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { cur = null; req(); });
  function smooth(s) { // snap near-straight drags to a clean roofline
    const a = s[0], b = s[s.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 20) { const dev = Math.max(...s.map(p => Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / L)); if (dev < Math.max(L * .045, cv.width * .006)) return [a, b]; } return s; }
  $('#pt-file').addEventListener('change', e => { const f = e.target.files[0]; if (f) load(URL.createObjectURL(f)); e.target.value = ''; });
  root.addEventListener('dragover', e => { e.preventDefault(); root.classList.add('over'); }); root.addEventListener('dragleave', () => root.classList.remove('over')); root.addEventListener('drop', e => { e.preventDefault(); root.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) load(URL.createObjectURL(f)); });
  night.addEventListener('input', () => { if (img) { mkBase(); req(); } }); size.addEventListener('input', req);
  $('#pt-undo').onclick = () => { strokes.pop(); req(); }; $('#pt-clear').onclick = () => { strokes = []; req(); };
  const blob = () => new Promise(r => cv.toBlob(r, 'image/jpeg', .9));
  $('#pt-save').onclick = async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(await blob()); a.download = 'my-house-lit-up.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };
  $('#pt-send').onclick = async () => { const f = new File([await blob()], 'my-house-lit-up.jpg', { type: 'image/jpeg' }), msg = 'Hi Steve, here is what I have in mind for my house. Can I get a quote?'; if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text: msg }); return; } catch (e) { if (e.name === 'AbortError') return; } } $('#pt-save').click(); hint.hidden = false; hint.textContent = 'Saved to your downloads. Attach it to a text to (775) 815-9488.'; };
  let loaded = false; new IntersectionObserver(([e], o) => { if (e.isIntersecting && !loaded) { loaded = true; o.disconnect(); load('media/sample-cabin.webp', true); } }, { rootMargin: '600px' }).observe(root);
  return { setLook(k) { look = k; req(); }, hasOwn: () => own };
}
