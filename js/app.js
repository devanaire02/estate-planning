/* The four doors. Each one shows the thing it opens, and gives a small preview of it when you point at it or tab to it. */
import { N, M, mix, ez, clamp, rnd, pass, go, init, resize, setAlive, setScroll, calm } from './lines.js';
import { slab, shadow, mirror, trace, room, edges, fit, arc, ease } from './slabs.js';
const $ = s => document.querySelector(s), rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
const near = (door, on) => { const say = () => on(door.matches(':hover,:focus-visible')); for (const e of ['mouseenter', 'mouseleave', 'focus', 'blur']) door.addEventListener(e, say); };

$('#y').textContent = new Date().getFullYear();
$('#seal').innerHTML = [[46, 12], [36, 12], [26, 12]].map(([r, n], q) => { let d = ''; for (let k = 0; k <= 720; k++) { const a = k / 720 * Math.PI * 2, z = r + 5 * Math.cos(n * a + q * Math.PI); d += (k ? 'L' : 'M') + (z * Math.cos(a)).toFixed(1) + ' ' + (z * Math.sin(a)).toFixed(1); } return `<path d="${d}"/>`; }).join('');

/* ---- what we want, and what it builds: the links are the ones in Estate Plan, Connected ---- */
const GOALS = ['Take care of my spouse', 'Shrink the state tax', 'Keep a way back'], PIECES = ['Foundation documents', 'Revocable living trust', 'Bypass and marital trusts', 'Spousal trust', 'Annuity trust'], LINKS = [[0, 0], [0, 1], [0, 2], [1, 2], [1, 3], [2, 0], [2, 3], [2, 4]];
$('.goals').innerHTML = GOALS.map(t => `<b>${t}</b>`).join(''); $('.pieces').innerHTML = PIECES.map(t => `<b>${t}</b>`).join('');
function silk(how, ms, lit) {
  const at = e => { const r = e.getBoundingClientRect(); return { x: r.left, r: r.right, h: r.height, c: r.top + scrollY + r.height / 2 }; }, g = [...$('.goals').children].map(at), p = [...$('.pieces').children].map(at), per = N / LINKS.length, out = LINKS.map(([a, b]) => [LINKS.filter(l => l[0] === a), LINKS.filter(l => l[1] === b)]);
  go((i, set) => { const k = Math.min(LINKS.length - 1, Math.floor(i / per)), l = LINKS[k], [from, to] = out[k], a = g[l[0]], b = p[l[1]], v = (i - k * per) / per - .5, f = (from.indexOf(l) + .5) / from.length - .5, t2 = (to.indexOf(l) + .5) / to.length - .5, y0 = a.c + (f + v / from.length * .82) * a.h * .92, y1 = b.c + (t2 + v / to.length * .9) * b.h * .94;
    for (let j = 0; j < M; j++) { const t = j / (M - 1); set(j, mix(a.r, b.x, t), mix(y0, y1, ez(clamp(t * 1.06 - .03))) + v * Math.sin(Math.PI * t) * rem() * (1.5 + .75 * Math.sin(t * 4.4 + k * 1.7))); }
    const thin = Math.max(1, Math.round(per * 1.9 / b.h)), shown = !(Math.round(i - k * per) % thin); /* fewer lines in a shorter window, so they stay fine lines */
    return { tone: 0, alpha: shown ? .66 : 0, width: .95, light: i % (lit ? 4 : 12) === 0 ? pass((lit ? .3 : .12) + rnd(i) * .08) : 0, phase: rnd(i), delay: k / LINKS.length }; }, how, ms);
}

/* ---- what if we moved: the states with an estate tax (lines across) or an inheritance tax (lines down) ---- */
const T = { AK: [0, 0], ME: [10, 0], VT: [9, 1], NH: [10, 1], WA: [0, 2], ID: [1, 2], MT: [2, 2], ND: [3, 2], MN: [4, 2], IL: [5, 2], WI: [6, 2], MI: [7, 2], NY: [8, 2], RI: [9, 2], MA: [10, 2], OR: [0, 3], NV: [1, 3], WY: [2, 3], SD: [3, 3], IA: [4, 3], IN: [5, 3], OH: [6, 3], PA: [7, 3], NJ: [8, 3], CT: [9, 3], CA: [0, 4], UT: [1, 4], CO: [2, 4], NE: [3, 4], MO: [4, 4], KY: [5, 4], WV: [6, 4], VA: [7, 4], MD: [8, 4], DE: [9, 4], AZ: [1, 5], NM: [2, 5], KS: [3, 5], AR: [4, 5], TN: [5, 5], NC: [6, 5], SC: [7, 5], DC: [8, 5], OK: [3, 6], LA: [4, 6], MS: [5, 6], AL: [6, 6], GA: [7, 6], HI: [0, 7], TX: [3, 7], FL: [8, 7] };
let TAX = { e: ['CT', 'DC', 'HI', 'IL', 'MA', 'MD', 'ME', 'MN', 'NY', 'OR', 'RI', 'VT', 'WA'], i: ['KY', 'MD', 'NE', 'NJ', 'PA'] };
function map() {
  const s = 44, w = 40, cell = ([x, y]) => [x * s + 1, y * s + 1], mid = c => cell(T[c]).map(v => v + w / 2), [ax, ay] = mid('IL'), [bx, by] = mid('FL'), box = $('#map'); box.setAttribute('viewBox', `0 0 ${11 * s - 2} ${8 * s - 2}`); box.setAttribute('preserveAspectRatio', 'xMidYMax meet');
  const cloth = (x, y, down) => `<g class="cloth">${Array.from({ length: 6 }, (_, i) => { const q = 8 + i * 4.8; return `<path d="M${down ? `${x + q} ${y + 8}v24` : `${x + 8} ${y + q}h24`}"/>`; }).join('')}</g>`;
  const tile = c => { const [x, y] = cell(T[c]); return `<rect class="${c === 'IL' ? 'from' : c === 'FL' ? 'to' : ''}" x="${x}" y="${y}" width="${w}" height="${w}"/>${TAX.e.includes(c) ? cloth(x, y) : TAX.i.includes(c) ? cloth(x, y, 1) : ''}`; };
  box.innerHTML = Object.keys(T).map(tile).join('') + `<g class="silk">${Array.from({ length: 11 }, (_, i) => { const u = i / 10 - .5; return `<path style="--i:${i}" pathLength="1" d="M${ax + u * 22} ${ay + w / 2}C${ax + u * 30 + 8} ${ay + 130 + u * 16} ${bx - 120} ${by + u * 44} ${bx - w / 2} ${by + u * 22}"/>`; }).join('')}</g>`;
}
map();
/* the published state file says which states have a tax; the list above is for when it can't be reached */
fetch('https://devanaire02.github.io/figures/states.json').then(r => r.ok ? r.json() : 0).then(f => { const all = Object.entries(f.states || {}).filter(([c]) => T[c]), has = k => all.filter(([, s]) => s[k] && s.tax?.length).map(([c]) => c), now = { e: has('estate'), i: has('inherit') }; if (all.length === 51 && now.e.length && JSON.stringify(now) !== JSON.stringify(TAX)) { TAX = now; map(); } }).catch(() => {});

/* ---- how each strategy works: one slab crosses the line ---- */
let across = 0, aim = 0, then = 0, moving = 0;
function slabs() {
  const cv = $('#slabs'), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; const c = fit(cv, W, H), u = rem(), h = Math.min(H * .135, W * .062), w = h * 4.1, d = [w * .2, -h * .42], deep = Math.min(2.2 * u, H * .12), floor = H - deep - .4 * u, wall = W / 2, gx = wall - w * 1.2 - d[0] - u * .6, ox = wall + w * .2 + u * .6, p = ease(across);
  room(c, W, H, floor, deep, wall, { soft: 1 }); edges(c, W, floor, deep, wall, { thick: Math.max(2.5, u * .17) });
  shadow(c, gx, floor, w, d[0]); shadow(c, ox, floor, w, d[0]); mirror(c, gx, floor, w, deep, 'own'); mirror(c, ox, floor, w, deep, 'heir');
  const pile = (x, n, tone) => { for (let i = 0; i < n; i++) slab(c, x, floor - (i + 1) * h, w, h, tone, { d, cap: i === n - 1 ? 1 : 0 }); };
  if (p > .02) trace(c, gx, floor, w, h, 3, 4, d, Math.min(1, p * 3)); pile(gx, 3, 'own'); pile(ox, 2, 'heir');
  const [x, y] = arc(gx, floor - 4 * h, ox, floor - 3 * h, Math.max(d[1] * -1 + 2, floor - 5.9 * h), p); if (p < 1) slab(c, x, y, w, h, 'own', { d, alpha: 1 - Math.max(0, p - .42) / .58 }); if (p > .42) slab(c, x, y, w, h, 'heir', { d, alpha: Math.min(1, (p - .42) / .3) });
}
function step(now) { const dt = Math.min(50, now - then); then = now; across = aim > across ? Math.min(aim, across + dt / 1500) : Math.max(aim, across - dt / 1500); slabs(); moving = across === aim ? 0 : requestAnimationFrame(step); }
near($('#d-strategies'), on => { aim = on ? 1 : 0; if (calm) { across = aim; slabs(); } else if (!moving && across !== aim) { then = performance.now(); moving = requestAnimationFrame(step); } });

/* ---- what each document does: the cabinet, whose drawers slide open ---- */
$('#cabinet').innerHTML = `<div class="stand"><div class="c3"><i class="floor"></i><i class="back"></i><i class="rt lt"></i><i class="rt"></i><i class="lid"></i><i class="base"></i>${[0, 8.8, 17.6, 26.4].map(y => `<i class="rail" style="top:${y}em"></i>`).join('')}${[[.05, .22], [.05, .44], [.3, .66]].map(([rest, open], k) => `<div class="dw" style="--k:${k};--rest:${rest};--open:${open}"><i class="sd"></i><i class="sd"></i><i class="bed"></i>${Array.from({ length: 8 }, (_, i) => `<i class="file" style="--i:${i};--t:${i % 4}"></i>`).join('')}<i class="inner"></i><i class="edge"></i><i class="face"></i></div>`).join('')}</div></div>`;

/* ---- start, and keep up with the window ---- */
init($('#gl')); let wait = 0; const lay = () => { resize(); silk('draw', 0); slabs(); };
document.fonts.ready.then(() => { silk('draw', calm ? 0 : 1600); slabs(); setAlive(true); document.body.classList.add('ready'); });
near($('#d-plan'), on => silk('move', 1, on));
addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(lay, 60); }); addEventListener('scroll', () => setScroll(scrollY), { passive: true });
