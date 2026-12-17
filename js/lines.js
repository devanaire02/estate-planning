/* The lines. One set of 304 fine lines carries every screen; a screen says where its lines go and the graphics chip draws them.
   Positions are in page pixels, before any scrolling. */
export const N = 304;
export const M = 160;
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ez = t => t * t * t * (t * (t * 6 - 15) + 10);
export const rnd = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
/* ink on a light page. Deep, middle and highlight for gold, then for onyx; overall weight; the grey for lines that step back; then deep, middle and highlight for copper */
const INK = [[.40, .28, .10], [.66, .49, .21], [.80, .62, .32], [.30, .29, .27], [.13, .125, .12], [.36, .34, .31], 1.3, [.66, .63, .57], [.45, .20, .06], [.69, .34, .11], [.80, .46, .20]];
/* Each line has M points: x, y, reach (how far it swings there) and turn (where it is in its turn). Lines with depth turn in space, so the near half is larger and brighter.
   Two kinds of change only. "draw": the old lines fade, then the new ones draw themselves from start to end. "move": the same lines go straight to their new place. */
const TILT = .26, NEAR = .16, SWELL = .08, CLOCK = 628.3185; /* the clock wraps here; every spin is a multiple of .01 and every light a whole number of passes, so nothing jumps */
const VS = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D uA,uB,uDA,uDB; uniform vec2 uRes; uniform float uMix,uR,uTime,uDpr,uScroll; out float vS,vT,vTone,vAl,vHalf,vHead,vZ,vR,vD; out vec2 vN;
int id; float spin; vec4 f;
vec4 Q(int s){ s=clamp(s,0,${M - 1}); return mix(texelFetch(uA,ivec2(s,id),0),texelFetch(uB,ivec2(s,id),0),uMix); }
vec3 P(int s){ vec4 q=Q(s); float t=float(clamp(s,0,${M - 1}))/${(M - 1).toFixed(1)}, a=q.w+spin, b=f.z+f.y*t+uTime*f.w, Y=sin(a)+f.x*sin(b), Z=cos(a)+f.x*cos(b), z=Z/(1.+abs(f.x)), g=vD*step(.0001,abs(f.y)), R=q.z*(1.+g*${SWELL.toFixed(3)}*sin(t*7.-uTime*.25)); return vec3(q.x+R*Z*${TILT.toFixed(3)}*g,q.y+R*Y/(1.-${NEAR.toFixed(3)}*z*g),z); }
void main(){ id=gl_InstanceID; int s=gl_VertexID>>1; float side=float((gl_VertexID&1)*2-1);
  vec4 c=mix(texelFetch(uDA,ivec2(0,id),0),texelFetch(uDB,ivec2(0,id),0),uMix), e=mix(texelFetch(uDA,ivec2(1,id),0),texelFetch(uDB,ivec2(1,id),0),uMix); spin=uTime*c.w; vD=e.z; f=mix(texelFetch(uDA,ivec2(2,id),0),texelFetch(uDB,ivec2(2,id),0),uMix);
  vec3 p3=P(s); vec2 p=p3.xy, d=P(s+1).xy-P(s-1).xy; float l=max(length(d),1e-4); vec2 n=vec2(-d.y,d.x)/l; vZ=p3.z;
  float w=c.z*mix(1.,mix(.62,1.,vZ*.5+.5),vD);
  vHalf=w*.5*uDpr; float h=vHalf+1.; vS=side*h; vT=float(s)/${(M - 1).toFixed(1)}; vTone=c.x; vAl=c.y; vN=n; vHead=e.x>0.?fract(uTime*e.x+e.y)*1.6-.2:-9.;
  float r=clamp(uR*1.4-e.w*.4,0.,1.); vR=r*r*(3.-2.*r)*1.03;
  vec2 q=(p-vec2(0.,uScroll))*uDpr+n*vS; gl_Position=c.y<=0.?vec4(2.,2.,0.,1.):vec4(q.x/uRes.x*2.-1.,1.-q.y/uRes.y*2.,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in float vS,vT,vTone,vAl,vHalf,vHead,vZ,vR,vD; in vec2 vN; uniform vec3 uC[6]; uniform vec3 uN; uniform vec3 uF[3]; uniform vec2 uL; uniform float uKey,uFlow,uPass,uFade; out vec4 o;
void main(){ if(vD>0.){ if(uPass==0.?vZ>=0.:vZ<0.) discard; } else if(uPass==0.) discard;
  float a=clamp(vHalf-abs(vS)+.5,0.,1.)*min(1.,vHalf*2.)*(1.-smoothstep(vR-.03,vR,vT))*uFade;
  float s=abs(dot(normalize(vN),uL)), sp=pow(s,9.);
  vec3 g=mix(mix(uC[0],uC[1],.25+.75*s),uC[2],sp*.55), c=mix(mix(uC[3],uC[4],.45+.55*s),uC[5],sp*.35), f=mix(mix(uF[0],uF[1],.45+.55*s),uF[2],sp*.3), k=mix(mix(mix(g,c,clamp(vTone,0.,1.)),uN,clamp(vTone-1.,0.,1.)),f,clamp(vTone-2.,0.,1.));
  float d=vHead-vT, q=(d>0.?exp(-d*15.):exp(d*140.))*step(-1.,vHead)*uFlow; k=mix(k,mix(mix(uC[2],uC[5],clamp(vTone,0.,1.)),uF[2],clamp(vTone-2.,0.,1.)),q*.95);
  float al=a*clamp(vAl*mix(1.,mix(.5,1.15,smoothstep(-.7,.6,vZ)),vD)*(1.+q*2.6),0.,1.); al=min(1.,al*uKey); o=vec4(k*al,al); }`;
const K = 12; let cv, gl, pr, U = {}, tex = {}, dpr = 1, mode = 'webgl', ctx;
const A = { p: new Float32Array(N * M * 4), d: new Float32Array(N * K) }, B = { p: new Float32Array(N * M * 4), d: new Float32Array(N * K) };
let need = true, alive = false, scroll = 0, L = [.42, .9], LT = [.42, .9], cap = 2;
function boot() {
  gl = /\bbasic\b/.test(location.search) ? null : cv.getContext('webgl2', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) { mode = 'basic'; ctx = cv.getContext('2d'); return; }
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; };
  pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr); gl.bindVertexArray(gl.createVertexArray());
  for (const n of ['uA', 'uB', 'uDA', 'uDB', 'uRes', 'uMix', 'uR', 'uFade', 'uTime', 'uDpr', 'uScroll', 'uPass', 'uC', 'uN', 'uF', 'uL', 'uKey', 'uFlow']) U[n] = gl.getUniformLocation(pr, n);
  ['uA', 'uB', 'uDA', 'uDB'].forEach((n, i) => { const t = tex[n] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.uniform1i(U[n], i); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); mode = 'lost'; }); cv.addEventListener('webglcontextrestored', () => location.reload());
}
const put = (i, w, a) => { gl.activeTexture(gl.TEXTURE0 + i); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, N, 0, gl.RGBA, gl.FLOAT, a); };
/* where the current change is: mix (old place to new), R (how much is drawn), f (fade) */
const ch = { how: 'draw', out: 0, ms: 1, t0: 0, done: true, f0: 1, rA: 1, r0: 1, blank: true };
function pose(now) { const e = ch.done ? 1e9 : now - ch.t0; if (ch.how === 'draw') return e < ch.out ? { mix: 0, R: ch.rA, f: ch.f0 * (1 - e / ch.out) } : { mix: 1, R: clamp((e - ch.out) / ch.ms), f: 1 }; const q = clamp(e / ch.ms); return { mix: ez(q), R: mix(ch.r0, 1, q), f: 1 }; }
/* fill(i, set): set(j, x, y, reach, turn) places point j of line i. It returns tone, alpha, width, spin, light, phase, depth, delay, swirl, coil, twist, whirl */
export function go(fill, how = 'draw', ms = 1250) { const now = performance.now(), p = pose(now);
  if (p.mix === 0 && !ch.blank && ch.how === 'draw') { how = 'draw'; ch.f0 = p.f; } /* the old lines were still fading: let them finish */
  else { if (p.mix >= 1) { A.p.set(B.p); A.d.set(B.d); } else { for (let j = 0; j < A.p.length; j++) A.p[j] = mix(A.p[j], B.p[j], p.mix); for (let j = 0; j < A.d.length; j++) A.d[j] = mix(A.d[j], B.d[j], p.mix); } ch.f0 = 1; ch.rA = ch.r0 = p.R; }
  for (let i = 0; i < N; i++) { const d = fill(i, (j, x, y, reach = 0, turn = 0) => { B.p.set([x, y, reach, turn], (i * M + j) * 4); }); B.d.set([d.tone || 0, d.alpha, d.width || 1.2, d.spin || 0, d.light || 0, d.phase || 0, d.depth || 0, d.delay || 0, d.swirl || 0, d.coil || 0, d.twist || 0, d.whirl || 0], i * K); }
  if (gl) { put(0, M, A.p); put(1, M, B.p); put(2, 3, A.d); put(3, 3, B.d); } Object.assign(ch, { how, out: ch.blank ? 0 : 260, ms: Math.max(1, ms), t0: now, done: calm || !ms, blank: false }); need = true; }
function size() { dpr = Math.min(devicePixelRatio || 1, cap); const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } need = true; }
/* some monitors run at a steady 30 a second. That is fine here, so only real stalls count as slow */
let last = 0, slow = 0, steps = 0;
function frame(now) { requestAnimationFrame(frame); if (document.hidden) { last = 0; return; }
  if (last) { const dt = now - last; if (dt > 48 && alive) slow++; else slow = Math.max(0, slow - .5); if (slow > 45 && steps < 2) { slow = 0; steps++; if (steps === 1) { cap = 1; size(); } else alive = false; } } last = now;
  if (!ch.done) { need = true; if (now - ch.t0 > ch.ms + (ch.how === 'draw' ? ch.out : 0)) ch.done = true; } const dx = LT[0] - L[0], dy = LT[1] - L[1]; if (Math.abs(dx) + Math.abs(dy) > .002) { L[0] += dx * .05; L[1] += dy * .05; need = true; }
  if (!need && !(alive && !calm)) return; need = false; draw(now); }
let held = 0, seen = 0; /* the drift keeps its own clock, so it pauses and resumes without a jump */
function draw(now) { const C = INK, o = pose(now); if (alive && !calm) held = (held + Math.min(.1, Math.max(0, (now - seen) / 1000))) % CLOCK; seen = now;
  if (mode === 'basic') return basic(C, o); if (mode !== 'webgl') return; gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform1f(U.uMix, o.mix); gl.uniform1f(U.uR, o.R); gl.uniform1f(U.uFade, o.f); gl.uniform1f(U.uTime, held); gl.uniform1f(U.uDpr, dpr); gl.uniform1f(U.uScroll, scroll); gl.uniform3fv(U.uC, C.slice(0, 6).flat()); gl.uniform3fv(U.uN, C[7]); gl.uniform3fv(U.uF, C.slice(8, 11).flat()); const l = Math.hypot(...L); gl.uniform2f(U.uL, L[0] / l, L[1] / l); gl.uniform1f(U.uKey, C[6]); gl.uniform1f(U.uFlow, calm ? 0 : 1);
  /* what passes behind first, then the front */
  for (const k of [0, 1]) { gl.uniform1f(U.uPass, k); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, M * 2, N); } }
/* plain drawing, for a computer that blocks the graphics chip */
function basic(C, o) { const css = a => `rgb(${a.map(v => Math.round(v * 255)).join()})`, at = (a, b, k) => mix(a[k], b[k], o.mix); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight); const oy = -scroll;
  for (const k of [0, 1]) {
    for (let i = 0; i < N; i++) { const a = i * K, al = at(A.d, B.d, a + 1), deep = at(A.d, B.d, a + 6) > 0; if (al <= 0 || (!deep && !k)) continue; const spin = held * at(A.d, B.d, a + 3), w = at(A.d, B.d, a + 2), dp = at(A.d, B.d, a + 6), sw = at(A.d, B.d, a + 8), co = at(A.d, B.d, a + 9), tw = at(A.d, B.d, a + 10) + held * at(A.d, B.d, a + 11); let r = clamp(o.R * 1.4 - at(A.d, B.d, a + 7) * .4); r = r * r * (3 - 2 * r);
      ctx.strokeStyle = css([C[1], C[4], C[7], C[9]][Math.round(at(A.d, B.d, a))]); ctx.globalAlpha = clamp(al * .8 * o.f * (deep && !k ? .6 : 1)); ctx.lineWidth = deep && !k ? w * .75 : w; ctx.beginPath(); let pen = false, px = 0, py = 0;
      for (let j = 0, e = Math.round(r * (M - 1)); j <= e && e; j += deep ? 1 : 3) { const q = (i * M + j) * 4, t = j / (M - 1), turn = at(A.p, B.p, q + 3) + spin, b = tw + co * t, Z = Math.cos(turn) + sw * Math.cos(b), z = Z / (1 + Math.abs(sw)), g = co ? dp : 0, R = at(A.p, B.p, q + 2) * (1 + g * SWELL * Math.sin(t * 7 - held * .25)), x = at(A.p, B.p, q) + R * Z * TILT * g, y = at(A.p, B.p, q + 1) + R * (Math.sin(turn) + sw * Math.sin(b)) / (1 - NEAR * z * g) + oy; if (deep && (k ? z < 0 : z >= 0)) pen = false; else { if (!pen) ctx.moveTo(j ? px : x, j ? py : y); ctx.lineTo(x, y); pen = true; } px = x; py = y; } ctx.stroke(); } } ctx.globalAlpha = 1; }
export const pass = v => Math.round(v * CLOCK) / CLOCK; /* a whole number of passes each time the clock wraps */
export const resize = () => size();
export function setAlive(v) { alive = v && steps < 2; need = true; }
export function setScroll(v) { scroll = v; need = true; }
export function lean(v) { LT = [v, .9]; }
export function init(canvas) { cv = canvas; try { boot(); } catch (e) { console.warn(e.message); gl = null; mode = 'basic'; const n = cv.cloneNode(); cv.replaceWith(n); cv = n; ctx = n.getContext('2d'); } size(); requestAnimationFrame(frame); }
