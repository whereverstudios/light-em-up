// "Carol of the Bells" (M. Leontovych, public domain melody), played on synthesized bells and mapped to the cabin's light channels.
const Hz = m => 440 * Math.pow(2, (m - 69) / 12);
export function createCarol(onEnd) {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  const ctx = new AC(), out = ctx.createGain(), comp = ctx.createDynamicsCompressor(); out.gain.value = .5; out.connect(comp); comp.connect(ctx.destination);
  const wet = ctx.createDelay(1), fb = ctx.createGain(), wg = ctx.createGain(); wet.delayTime.value = .23; fb.gain.value = .34; wg.gain.value = .22; out.connect(wet); wet.connect(fb); fb.connect(wet); wet.connect(wg); wg.connect(comp);
  const q = 60 / 172, ev = []; let bar = 0; const t0 = ctx.currentTime + .15;
  const bell = (m, t, v, d = 1.4) => { for (const [r, a, k] of [[1, 1, 1], [2.0, .5, .7], [2.76, .28, .4], [5.4, .12, .22]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = Hz(m) * r; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a * .22, t + .004); g.gain.exponentialRampToValueAtTime(.0004, t + d * k); o.connect(g); g.connect(out); o.start(t); o.stop(t + d * k + .05); } };
  const bass = (m, t, d, v) => { const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = Hz(m); f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(180, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .3, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + d + .05); };
  const hit = (ch, t, k, pos) => ev.push({ ch, t, k, pos });
  const motif = (b, tr, v, ch, oct) => { const n = [[0, 82], [1, 81], [1.5, 82], [2, 79]]; n.forEach(([p, m], i) => { const t = t0 + (b * 3 + p) * q; bell(m + tr[i], t, v); if (oct) bell(m + tr[i] - 12, t, v * .7); hit(ch, t, 1, i / 3); }); };
  const Z = [0, 0, 0, 0], UP = [4, 3, 4, 3];
  const BL = [55, 53, 51, 50];
  for (let i = 0; i < 4; i++) motif(bar + i, Z, .55, 2); bar += 4;
  for (let i = 0; i < 4; i++) { motif(bar + i, Z, .6, 2); const t = t0 + (bar + i) * 3 * q; bass(BL[i], t, 3 * q, .6); hit(3, t, 1.1); hit(5, t, .8); } bar += 4;
  for (let i = 0; i < 4; i++) { motif(bar + i, UP, .55, 0); motif(bar + i, Z, .4, 2); const t = t0 + (bar + i) * 3 * q; bass(BL[i], t, 3 * q, .7); hit(3, t, 1.1); hit(4, t, .8); } bar += 4;
  for (let i = 0; i < 4; i++) { motif(bar + i, UP, .6, 0, true); const t = t0 + (bar + i) * 3 * q; bass(BL[i] - 12, t, 3 * q, .8); bass(BL[i], t, 3 * q, .5); [0, 1, 2].forEach(p => hit(5, t + p * q, .9)); hit(3, t, 1.2); hit(4, t, 1.1); } bar += 4;
  [[74, 76, 78, 79, 81, 82], [84, 82, 81, 79, 78, 76]].forEach((run, r) => { [0, 1].forEach(rep => { run.forEach((m, i) => { const t = t0 + ((bar + r * 2 + rep) * 3 + i * .5) * q; bell(m + (r ? 0 : 0), t, .6, .9); bell(m - 12, t, .35, .9); hit(0, t, 1.2, r ? 1 - i / 5 : i / 5); if (i % 2 === 0) hit(2, t, .8); }); const t = t0 + (bar + r * 2 + rep) * 3 * q; bass(38, t, 3 * q, .9); hit(4, t, 1.2); hit(5, t, 1); hit(3, t, 1); }); }); bar += 4;
  for (let i = 0; i < 4; i++) { motif(bar + i, i < 2 ? UP : Z, .6 - i * .08, i < 2 ? 0 : 2, i < 2); const t = t0 + (bar + i) * 3 * q; bass(BL[i] - 12, t, 3 * q, .8 - i * .12); hit(3, t, 1.1); hit(4, t, .8); } bar += 4;
  { const t = t0 + bar * 3 * q; [55, 67, 70, 74, 79, 82, 86].forEach((m, i) => bell(m, t + i * .035, .6, 3.4)); bass(43, t, 3, 1); for (let c = 0; c < 6; c++) hit(c, t, 2.2); }
  const end = t0 + bar * 3 * q + 2.6; let done = false; ev.sort((a, b) => a.t - b.t);
  return {
    bars: bar, levels() {
      const now = ctx.currentTime, L = [0, 0, 0, 0, 0, 0], rake = [], fin = now > end - 2.6 ? 1 : 0;
      for (const e of ev) { const d = now - e.t; if (d < 0) break; if (d > 1.4) continue; const v = e.k * Math.exp(-d * (e.k > 2 ? .9 : 4.6)); if ((e.ch === 0 || e.ch === 2) && e.pos !== undefined) rake.push([e.ch, e.pos, v]); else L[e.ch] = Math.max(L[e.ch], v); }
      const seg = ch => b => { let s = Math.max(.05, L[ch]); for (const [c, p, v] of rake) if (c === ch) { const d = Math.abs(b.u - p); s = Math.max(s, v * Math.exp(-d * d * 14)); } return s; };
      if (now > end && !done) { done = true; setTimeout(() => { onEnd && onEnd(); ctx.close(); }); }
      return [seg(0), L[1], seg(2), Math.max(.04, L[3]), Math.max(.05, L[4]), Math.max(.05, L[5])].map((x, i) => fin && typeof x !== 'function' ? Math.max(x, .5) : x);
    }, progress: () => Math.min(1, Math.max(0, (ctx.currentTime - t0) / (end - t0))), stop() { if (!done) { done = true; out.gain.value = 0; ctx.close(); onEnd && onEnd(); } },
  };
}
