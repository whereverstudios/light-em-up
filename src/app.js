import { LOOKS, PATTERNS, SYSTEMS } from './looks.js';
import { createScene } from './scene.js';
import { createCarol } from './carol.js';
import { bench } from './bench.js';
import { photoTool } from './photo.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement, PHONE = '+17758159488';
let look = 'classic', custom = null; const palette = () => custom ? [custom] : LOOKS[look].colors;

/* hero scene */
const hero = $('.hero'); let S = null;
try { S = createScene($('#cabin'), { reduce, offset: (W, H, pr) => pr ? [0, -H * .083] : [-W * (W < 1100 ? .15 : .19), -H * .015] }); S.state.look = look; S.setLook(look); S.setSystem('c9'); }
catch (e) { root.classList.add('no-gl'); }

/* page strands follow the controller */
const BULB = 'M-8.5,-13C-19,-8 -22,5 -17,17C-12.5,28 -5,34 0,43C5,34 12.5,28 17,17C22,5 19,-8 8.5,-13Z';
function strands() {
  $$('.strand').forEach(el => { const W = el.clientWidth || innerWidth, n = Math.max(5, Math.round(W / 92)), sw = 4, y = u => 14 + 20 * Math.pow(Math.sin(u * Math.PI * sw), 2); let d = '', b = '';
    for (let i = 0; i <= 120; i++) d += (i ? 'L' : 'M') + (i / 120 * W).toFixed(1) + ',' + y(i / 120).toFixed(1);
    for (let i = 0; i < n; i++) { const u = (i + .5) / n; b += `<g transform="translate(${(u * W).toFixed(1)},${(y(u) + 15).toFixed(1)}) scale(.46)" style="--i:${i}"><circle class="gl" r="62" cy="12"/><path class="sk" d="M-10,-33H10V-13H-10Z"/><path class="bu" d="${BULB}"/></g>`; }
    el.innerHTML = `<svg width="${W}" height="92" viewBox="0 0 ${W} 92" aria-hidden="true"><path class="cd" d="${d}"/>${b}</svg>`; });
  paint();
}
function paint() { const p = palette(); $$('.strand g').forEach((g, i) => g.style.setProperty('--c', p[(+g.style.getPropertyValue('--i')) % p.length])); for (let i = 0; i < 5; i++) root.style.setProperty('--l' + (i + 1), p[i % p.length]); $$('.h-lit .ch').forEach((c, i) => c.style.setProperty('--c', p[i % p.length])); }
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth !== rw) { rw = innerWidth; strands(); } });
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && (e.target.classList.add('in'), io.unobserve(e.target))), { threshold: .15, rootMargin: '0px 0px -6% 0px' }); $$('.strand,.rv').forEach(e => io.observe(e));

/* headline letters are the first strand */
const h1 = $('.h-lit'); { const txt = h1.textContent.trim(); h1.setAttribute('aria-label', txt); h1.innerHTML = txt.split(' ').map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<span class="ch">${c}</span>`).join('')}</span>`).join(' '); $$('.ch', h1).forEach((c, i) => c.style.setProperty('--i', i)); }

/* the plug */
const rig = $('.rig'), plug = $('.plug'), cord = $('#cordp'); let px = 0, max = 0, pid = null, sx = 0, moved = 0, on = false;
const setPlug = v => { px = Math.max(0, Math.min(max, v)); plug.style.transform = `translateX(${px}px)`; const e = 8 + px, s = Math.max(6, 34 - px * .12); cord && cord.setAttribute('d', `M-400,34C-160,34 -120,${34 + s} -40,${34 + s * .6}S${e - 30},34 ${e},34`); };
const measure = () => { max = rig.clientWidth - plug.offsetWidth - $('.outlet').offsetWidth + 22; if (on) setPlug(max); }; measure(); setPlug(0); addEventListener('resize', measure);
function ignite() { if (on) return; on = true; plug.style.transition = 'transform .16s cubic-bezier(.5,0,1,.6)'; setPlug(max); setTimeout(() => { hero.classList.add('on'); root.classList.add('lit'); S && S.power(); navigator.vibrate && navigator.userActivation?.hasBeenActive && navigator.vibrate(18); setTimeout(() => { hero.classList.add('docked'); $('.dock').inert = false; plug.tabIndex = -1; }, reduce ? 200 : 1150); }, reduce ? 0 : 150); }
plug.addEventListener('pointerdown', e => { if (on) return; pid = e.pointerId; plug.setPointerCapture(pid); sx = e.clientX - px; moved = 0; plug.style.transition = 'none'; rig.classList.add('grab'); });
plug.addEventListener('pointermove', e => { if (pid === null || on) return; moved = Math.max(moved, Math.abs(e.clientX - sx - px)); setPlug(e.clientX - sx); if (px > max * .93) { pid = null; ignite(); } });
const drop = () => { if (pid === null) return; pid = null; rig.classList.remove('grab'); if (!on) { plug.style.transition = 'transform .4s cubic-bezier(.2,.8,.2,1)'; setPlug(0); } }; plug.addEventListener('pointerup', drop); plug.addEventListener('pointercancel', drop);
plug.addEventListener('click', () => ignite()); $('.outlet').addEventListener('click', ignite);
const idle = setTimeout(ignite, 9000); addEventListener('scroll', () => { if (!on && scrollY > 90) ignite(); }, { passive: true });

/* dock */
const mk = (host, items, cur, cb, inner) => { host.innerHTML = Object.entries(items).map(([k, v]) => `<button type="button" data-k="${k}" aria-pressed="${k === cur}">${inner ? inner(k, v) : v}</button>`).join(''); host.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; press(host, b.dataset.k); cb(b.dataset.k); }); };
const press = (host, k) => $$('button', host).forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
const chip = (k, v) => `<i>${(v.sweep ? v.colors.filter((_, i) => i % 2 === 0) : v.colors).slice(0, 5).map(c => `<b style="background:${c};box-shadow:0 0 9px ${c}"></b>`).join('')}</i><span>${v.name}</span>`;
const PT = photoTool($('.pt'));
function pick(k) { look = k; custom = null; S && S.setLook(k); paint(); benches.forEach(b => b.reset()); press($('#looks'), k); }
mk($('#looks'), LOOKS, look, k => { stopShow(); pick(k); $('#looks [data-k=' + k + ']').scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' }); }, chip);
mk($('#patterns'), PATTERNS, 'steady', k => S && S.setPattern(k)); mk($('#systems'), SYSTEMS, 'c9', k => S && S.setSystem(k));
mk($('#pt-looks'), LOOKS, look, k => PT.setLook(k), chip);
$('#mix').addEventListener('input', e => { custom = e.target.value; stopShow(); S && S.setCustom(custom); press($('#looks'), ''); paint(); });

/* carol of the bells */
let show = null; const play = $('#play'); function stopShow() { if (show) { const s = show; show = null; s.stop(); } }
play.addEventListener('click', () => { if (show) return stopShow(); ignite(); const c = createCarol(() => { show = null; S && S.setShow(null); play.classList.remove('on'); $('span', play).textContent = 'Play the light show'; }); if (!c) return; show = c; S && S.setShow(c); play.classList.add('on'); $('span', play).textContent = 'Stop the show'; const tick = () => { if (!show) return; play.style.setProperty('--p', c.progress()); requestAnimationFrame(tick); }; tick(); });
new IntersectionObserver(([e]) => { if (!e.isIntersecting) stopShow(); }).observe(hero);

/* drag to look around, tap to send a pulse */
const cab = $('#cabin'); let g = null; if (S) {
  cab.addEventListener('pointerdown', e => { g = { x: e.clientX, y: e.clientY, a: S.state.ty, b: S.state.tp, m: 0 }; S.state.drag = true; });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { S.state.mx += ((e.clientX / innerWidth * 2 - 1) - S.state.mx) * .2; S.state.my += ((e.clientY / innerHeight * 2 - 1) - S.state.my) * .2; } if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; g.m = Math.max(g.m, Math.hypot(dx, dy)); S.state.ty = Math.max(-.85, Math.min(.85, g.a - dx / innerWidth * 2)); S.state.tp = Math.max(-.04, Math.min(.3, g.b + dy / innerHeight * .8)); }, { passive: true });
  const end = e => { if (g && g.m < 6 && e.type === 'pointerup' && on) { const r = cab.getBoundingClientRect(); S.tap((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)); } g = null; S.state.drag = false; }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
}

/* brands */
const benches = $$('canvas[data-bench]').map(c => bench(c, c.dataset.bench, palette, reduce)); paint();
$$('[data-see]').forEach(b => b.addEventListener('click', () => { const k = b.dataset.see; ignite(); S && S.setSystem(k); press($('#systems'), k); if (k !== 'c9' && look === 'classic') pick('rainbow'); if (k === 'c9') pick('classic'); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); }));

/* same cabin slider */
const cmp = $('.cmp'), rng = $('.cmp input'); const cset = v => cmp.style.setProperty('--x', v + '%'); rng.addEventListener('input', () => cset(rng.value));
if (!reduce) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); let t0 = performance.now(); const go = n => { const t = Math.min(1, (n - t0) / 1900), v = 50 + Math.sin(t * Math.PI * 2) * 34 * (1 - t * .25); if (document.activeElement === rng) return; rng.value = v; cset(v); t < 1 && requestAnimationFrame(go); }; requestAnimationFrame(go); } }, { threshold: .5 }).observe(cmp);

/* gallery */
const dlg = $('#lb'), dimg = $('img', dlg), shots = $$('.gal button'); let gi = 0; const showImg = i => { gi = (i + shots.length) % shots.length; const im = $('img', shots[gi]); dimg.src = im.src; dimg.alt = im.alt; $('p', dlg).textContent = im.alt; };
shots.forEach((b, i) => b.addEventListener('click', () => { showImg(i); dlg.showModal(); })); $('.lb-n', dlg).onclick = () => showImg(gi + 1); $('.lb-p', dlg).onclick = () => showImg(gi - 1); $('.lb-x', dlg).onclick = () => dlg.close(); dlg.addEventListener('click', e => e.target === dlg && dlg.close()); dlg.addEventListener('keydown', e => { if (e.key === 'ArrowRight') showImg(gi + 1); if (e.key === 'ArrowLeft') showImg(gi - 1); });

/* quote by text */
$('#quote').addEventListener('submit', e => { e.preventDefault(); const f = new FormData(e.target), want = f.getAll('want'); const m = [`Hi Steve, this is ${f.get('name')}. I'd like a quote.`, `Where: ${f.get('town')}`, want.length && `Looking for: ${want.join(', ')}`, f.get('lights') && `Lights: ${f.get('lights')}`, f.get('notes') && `Notes: ${f.get('notes')}`, 'Sending a photo of the house next.'].filter(Boolean).join('\n'); const o = $('.sent'); o.hidden = false; $('textarea', o).value = m; location.href = `sms:${PHONE}?&body=${encodeURIComponent(m)}`; o.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }); });
$('#copy').onclick = async e => { const t = $('.sent textarea'); try { await navigator.clipboard.writeText(t.value); e.target.textContent = 'Copied'; } catch { t.select(); } };
const men = $('.burger'), nav = $('#nav'); men.onclick = () => { const o = nav.classList.toggle('open'); men.setAttribute('aria-expanded', o); }; nav.addEventListener('click', e => e.target.closest('a') && (nav.classList.remove('open'), men.setAttribute('aria-expanded', false)));
addEventListener('scroll', () => $('header').classList.toggle('st', scrollY > 60), { passive: true });
strands(); window.__leu = { S, ignite, pick };
