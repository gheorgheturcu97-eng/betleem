// ✨ Fundal viu: a background drawn live on the graphics card, at the screen's own resolution (4K on a 4K screen).
// „Lumină divină”: a very strong golden light above the centre, volumetric rays that open slowly, silk veils dancing
// around the light, smoke drifting, golden particles coming towards you out of the light. Everything moves on one loop
// (15 s at speed 1) that has no seam. A preset is a small .viu file (JSON) in the media folder: it syncs like any
// background, and the operator changes it in Studio fundal viu (control page).
// Stability first: 30 frames a second at most, the drawing size drops by itself if the computer cannot keep up,
// nothing is drawn while the window is hidden, and a screen without WebGL simply stays black under the lyrics.

export const LOOP = 15;                                   // seconds of one loop at speed 1
export const DEFAULTS = Object.freeze({
  kind: 'divina', light: 1, speed: 1, particles: 1, brightness: 1, clean: 0.6, center: 'luminos', palette: 'aur',
  rays: true, veils: true, smoke: true, sparks: true, pulse: true, quality: 'auto',
});
// colours: deep black under, warm gold, champagne, soft amber, warm white
export const PALETTES = {
  aur:      { gold: [1.0, 0.70, 0.34], champ: [0.98, 0.88, 0.70], amber: [1.0, 0.58, 0.24], white: [1.0, 0.95, 0.86] },
  sampanie: { gold: [1.0, 0.80, 0.52], champ: [1.0, 0.92, 0.80], amber: [1.0, 0.70, 0.40], white: [1.0, 0.97, 0.92] },
  albastru: { gold: [0.50, 0.68, 1.0], champ: [0.80, 0.88, 1.0], amber: [1.0, 0.74, 0.42], white: [0.92, 0.96, 1.0] },
  violet:   { gold: [0.78, 0.56, 1.0], champ: [0.92, 0.84, 1.0], amber: [1.0, 0.70, 0.42], white: [0.98, 0.94, 1.0] },
  rosu:     { gold: [1.0, 0.40, 0.26], champ: [1.0, 0.80, 0.66], amber: [1.0, 0.56, 0.24], white: [1.0, 0.93, 0.86] },
};
export const PALETTE_NAMES = { aur: 'Auriu', sampanie: 'Șampanie', albastru: 'Albastru', violet: 'Violet', rosu: 'Roșu cald' };

const num = (v, lo, hi, d) => { v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
/** Any object (a .viu file, the studio's controls) → a clean preset. */
export function cleanPreset(o = {}) {
  const d = DEFAULTS, b = (v, def) => typeof v === 'boolean' ? v : def;
  return {
    kind: 'divina', v: 1,
    light: num(o.light, 0, 2, d.light), speed: num(o.speed, 0.1, 3, d.speed), particles: num(o.particles, 0, 3, d.particles),
    brightness: num(o.brightness, 0.2, 2, d.brightness), clean: num(o.clean, 0, 1, d.clean),
    center: o.center === 'liber' ? 'liber' : 'luminos', palette: PALETTES[o.palette] ? o.palette : d.palette,
    rays: b(o.rays, d.rays), veils: b(o.veils, d.veils), smoke: b(o.smoke, d.smoke), sparks: b(o.sparks, d.sparks), pulse: b(o.pulse, d.pulse),
    quality: ['auto', '4k', '1080', 'eco'].includes(o.quality) ? o.quality : d.quality,
  };
}

const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;
const FS = `#version 300 es
precision highp float;
uniform vec2 R; uniform float PH, uLight, uBright, uDens, uClean, uPulse, uRays, uVeils, uSmoke, uParts, uSeed;
uniform vec2 uSrc; uniform vec3 uGold, uChamp, uAmber, uWhite;
out vec4 outc;
const float TAU = 6.2831853;
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x), mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x), mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p, int o){ float a=.5, s=0.0; for(int i=0;i<6;i++){ if(i>=o) break; s+=a*n3(p); p=p*2.03+vec3(17.1,9.2,3.7); a*=.5; } return s; }
// a field that moves and comes back exactly to where it was after one loop: it slides along a small circle in noise space
float fl(vec2 p, float r, float sd, int o){ float th=TAU*PH+sd; return fbm(vec3(p + r*vec2(cos(th), sin(th)), sd + r*.8*sin(th)), o); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
// silk: a warped field around the light, turning back and forth (a dance, not a spin)
float silk(vec2 p){
  vec2 d = p - uSrc; float r = length(d);
  d = rot(0.55*sin(TAU*PH + r*2.2) + r*0.9) * d;
  vec2 q = d*vec2(0.9, 1.25);
  float wx = fl(q*0.8 + vec2(1.7, 9.2), .35, uSeed+21.0, 2), wy = fl(q*0.8 + vec2(8.3, 2.8), .35, uSeed+29.0, 2);
  return fl(q*0.9 + 2.4*vec2(wx, wy), .25, uSeed+37.0, 2);
}
void main(){
  vec2 p = (gl_FragCoord.xy - 0.5*R)/R.y;
  float th = TAU*PH;
  float pulse = 1.0 + uPulse*0.09*sin(th);                         // the light breathes, slowly (once a loop)
  float open = 0.80 + 0.20*(0.5 - 0.5*cos(th));                    // the rays open little by little, then close back
  vec2 d = p - uSrc; float dist = length(d), ang = atan(d.x, -d.y);

  // ── rays
  float rn = fl(vec2(ang*5.5, 0.0), .9, uSeed+3.0, 4), rn2 = fl(vec2(ang*17.0, 3.0), .6, uSeed+7.0, 3);
  float ray = pow(clamp(rn*1.45-.25, 0.0, 1.0), 3.0)*3.4 + pow(clamp(rn2*1.35-.25, 0.0, 1.0), 4.0)*2.2;
  ray *= smoothstep(1.25*open, 0.05, abs(ang)) * exp(-dist*1.25) * uRays;
  float shaft = exp(-ang*ang/(0.004*open)) * exp(-dist*1.4) * 0.5 * uRays;
  float light = (ray + shaft) * pulse * uLight;
  float core = (exp(-dist*16.0)*1.5 + exp(-dist*4.5)*0.28 + exp(-abs(d.y)*160.0)*exp(-abs(d.x)*3.0)*0.18) * pulse * uLight;

  // ── smoke / haze lit by the light
  float hz = fl(p*2.2 + vec2(0.0, -0.2), .5, uSeed+11.0, 5);
  float haze = pow(clamp(hz*1.5-.35, 0.0, 1.0), 2.0) * uSmoke;
  float hz2 = fl(p*0.9 + vec2(4.0, 1.0), .3, uSeed+15.0, 4);
  float drift = pow(clamp(hz2*1.6-.45, 0.0, 1.0), 2.0) * uSmoke;

  // ── silk veils: fine threads of even width, a translucent sheet behind each
  float veil = 0.0;
  if (uVeils > 0.0) {
    float f = silk(p), e = 0.0015;
    float gl = max(length(vec2(silk(p + vec2(e, 0.0)) - f, silk(p + vec2(0.0, e)) - f)/e), 1e-3);
    float fr = fract(f*13.0), sd = fr/(13.0*gl);
    for (int k = 0; k < 5; k++) { float o = sd - 0.0045*float(k)*(1.0+0.5*float(k)); veil += exp(-o*o/(0.0017*0.0017)) * (1.0-0.17*float(k)); }
    veil = veil*1.3 + exp(-sd*10.0)*0.42;
    veil *= smoothstep(0.10, 0.55, gl) * smoothstep(0.30, 0.56, fl(p*1.3 + vec2(5.1, 2.7), .4, uSeed+51.0, 3));
    veil *= smoothstep(0.06, 0.22, dist) * exp(-dist*0.9) * uVeils;
  }

  // ── particles coming out of the light, towards you (layers that grow and fade: no seam)
  float parts = 0.0, bok = 0.0;
  if (uParts > 0.0) for (int L = 0; L < 4; L++) {
    float f = fract(PH*2.0 + float(L)*0.25);
    float sc = 0.55*exp2(f*2.2);
    float fade = smoothstep(0.0, 0.22, f) * smoothstep(1.0, 0.72, f);
    vec2 q = (p - uSrc)/sc + vec2(0.0, 0.02*sin(th + float(L)));
    float cs = 0.055; vec2 g = q/cs, id0 = floor(g);
    for (int oy = -1; oy <= 1; oy++) for (int ox = -1; ox <= 1; ox++) {
      vec2 id = id0 + vec2(ox, oy), h = h22(id + float(L)*37.0 + uSeed);
      if (h12(id*1.37 + float(L)*5.1 + uSeed) > 0.16*uDens) continue;
      vec2 pos = id + 0.15 + 0.7*h;
      float dd = length(g - pos)*cs*sc, sz = (0.0009 + 0.0015*h.y)*sc;
      float tw = 0.6 + 0.4*sin(TAU*(PH*float(2 + int(h.x*4.0)) + h.x*3.0));
      parts += (exp(-dd*dd/(sz*sz)) + exp(-dd/(sz*4.5))*0.22) * tw * fade * (0.5 + h.x);
      float br = sz*5.0; bok += smoothstep(br, br*0.7, dd) * smoothstep(0.55, 0.9, f) * fade * 0.10 * h.y;   // the closest ones, out of focus
    }
  }
  parts *= uParts; bok *= uParts;

  // ── together
  vec3 col = mix(uGold, uWhite, clamp(light*0.35, 0.0, 1.0)) * light * (0.32 + haze*1.7);
  col += uGold*light*drift*0.6 + uAmber*(haze*0.025 + drift*0.03);
  col += uWhite*core;
  col += uChamp * veil * (0.16 + light*1.8 + exp(-dist*1.2)*0.5);
  vec3 spc = mix(uAmber, uWhite, 0.25);
  col += spc * parts * (0.35 + light*2.0 + exp(-dist*1.3)*0.8) + mix(uAmber, uGold, 0.5) * bok;

  // ── the lyrics' place stays calm: less light and fewer effects in the middle
  float m = exp(-pow(p.x/0.62, 2.0) - pow((p.y + 0.04)/0.22, 2.0));
  col *= 1.0 - uClean*0.6*m;

  // ── film look: soft shoulder, highlights going to warm white, vignette, no banding
  col *= uBright;
  col = 1.0 - exp(-col*1.25);
  float lum = max(col.r, max(col.g, col.b));
  col = mix(col, vec3(lum)*uWhite, smoothstep(0.75, 1.0, lum)*0.35);
  vec2 v = p/vec2(R.x/R.y*0.5, 0.5);
  col *= 1.0 - 0.32*dot(v*0.7, v*0.7);
  col = pow(clamp(col, 0.0, 1.0), vec3(1.12));
  col += (h12(gl_FragCoord.xy + fract(PH*97.0)*311.0) - 0.5)/255.0;
  outc = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function program(gl) {
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) || 'shader'); return x; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(p);
  const U = {}; for (const n of ['R', 'PH', 'uLight', 'uBright', 'uDens', 'uClean', 'uPulse', 'uRays', 'uVeils', 'uSmoke', 'uParts', 'uSeed', 'uSrc', 'uGold', 'uChamp', 'uAmber', 'uWhite']) U[n] = gl.getUniformLocation(p, n);
  return U;
}
function draw(gl, U, P, ph, w, h) {
  const c = PALETTES[P.palette] || PALETTES.aur;
  gl.viewport(0, 0, w, h);
  gl.uniform2f(U.R, w, h); gl.uniform1f(U.PH, ph);
  gl.uniform1f(U.uLight, P.light); gl.uniform1f(U.uBright, P.brightness); gl.uniform1f(U.uDens, P.particles);
  gl.uniform1f(U.uClean, P.clean); gl.uniform1f(U.uPulse, P.pulse ? 1 : 0);
  gl.uniform1f(U.uRays, P.rays ? 1 : 0); gl.uniform1f(U.uVeils, P.veils ? 1 : 0); gl.uniform1f(U.uSmoke, P.smoke ? 1 : 0); gl.uniform1f(U.uParts, P.sparks ? 1 : 0);
  gl.uniform1f(U.uSeed, 1.3);
  // „centru luminos”: the light just above the lyrics; „centru liber”: the light above the top edge, rays coming in from it
  gl.uniform2f(U.uSrc, 0, P.center === 'liber' ? 0.62 : 0.40);
  gl.uniform3fv(U.uGold, c.gold); gl.uniform3fv(U.uChamp, c.champ); gl.uniform3fv(U.uAmber, c.amber); gl.uniform3fv(U.uWhite, c.white);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const MAXW = { auto: 3840, '4k': 3840, '1080': 1920, eco: 1280 };

/**
 * Draw a preset live into a canvas. → { set(preset), still(bool), destroy() }
 * still = true: one picture, no motion (the small preview while the hall window is open, so the motion runs only once).
 */
export function mount(canvas, preset) {
  let P = cleanPreset(preset), stillMode = false, raf = 0, last = 0, ph = 0, scale = 1, slow = 0, dead = false, U = null;
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  if (!gl) return { set() {}, still() {}, destroy() {}, ok: false };
  try { U = program(gl); } catch (e) { console.warn('fundal viu:', e.message); return { set() {}, still() {}, destroy() {}, ok: false }; }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
  canvas.addEventListener('webglcontextrestored', () => { try { U = program(gl); go(); } catch {} });
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), cw = canvas.clientWidth || 640, ch = canvas.clientHeight || 360;
    const k = Math.min(1, MAXW[P.quality] / (cw * dpr)) * scale;
    const w = Math.max(64, Math.round(cw * dpr * k)), h = Math.max(36, Math.round(ch * dpr * k));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  };
  const frame = now => {
    raf = 0; if (dead) return;
    const dt = last ? (now - last) / 1000 : 0;
    if (last && dt < 1 / 31) { raf = requestAnimationFrame(frame); return; }      // 30 frames a second is plenty for slow light
    last = now;
    if (P.quality === 'auto' && dt > 0.045 && dt < 1) { if (++slow > 20 && scale > 0.4) { scale = Math.max(0.4, scale * 0.85); slow = 0; } } else slow = Math.max(0, slow - 1);
    ph = (ph + Math.min(dt, 0.1) * P.speed / LOOP) % 1;
    size(); draw(gl, U, P, ph, canvas.width, canvas.height);
    if (!stillMode && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const go = () => { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(frame); } };
  const vis = () => { if (!document.hidden) go(); };
  document.addEventListener('visibilitychange', vis);
  go();
  return {
    ok: true,
    set(p) { P = cleanPreset(p); scale = 1; go(); },
    still(s) { stillMode = !!s; go(); },
    destroy() { dead = true; cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}

let shared = null;
/** One picture of a preset (a small JPEG), for the gallery and the slide thumbnails. → Promise<Blob|null> */
export async function snapshot(preset, w = 320, h = 180, at = 0.3) {
  try {
    if (!shared) { const c = document.createElement('canvas'); const gl = c.getContext('webgl2', { preserveDrawingBuffer: true, alpha: false }); if (!gl) return null; shared = { c, gl, U: program(gl) }; }
    shared.c.width = w; shared.c.height = h;
    draw(shared.gl, shared.U, cleanPreset(preset), at, w, h);
    return await new Promise(ok => shared.c.toBlob(ok, 'image/jpeg', 0.8));
  } catch { return null; }
}

/** The preset inside a .viu file of the media folder. */
export async function loadPreset(name) {
  try { return cleanPreset(await fetch('/media/' + encodeURIComponent(name)).then(r => r.json())); } catch { return cleanPreset({}); }
}
