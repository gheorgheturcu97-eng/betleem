// ✨ Fundal viu: a background drawn live on the graphics card, at the screen's own resolution (4K on a 4K screen).
// Six scenes, one look: deep black and golden light.
//   divina      Lumina cerească: a strong light above, rays that open, silk veils dancing round it, smoke, sparks
//   matase      Lumea de mătase: black satin in waves, a light travelling across its folds
//   stea        Steaua Betleemului: night sky, clouds, a star that grows, a far horizon
//   particule   Particule fără sfârșit: ribbons of golden dust; at the big moment they part like curtains round a light
//   cruce       Crucea de lumină: a cross drawn by light, little by little, above dark clouds
//   sarbatoare  Sărbătoarea: bursts of golden sparks with trails, a lens flare
//   fereastra   Fereastra: a dark room, snow behind a window, cold moonlight; at the turn a warm light comes in (monologue)
//   lumanare    Lumânarea: one small flame in the dark; at the turn its light fills everything (poem)
// Not everything at once: every scene is quiet in the verses and has its own big moment in the chorus / the end
// („Moment”, or by itself from the section on screen). The LED bars of the church light the cloth from below in their
// colour, and the background takes the same colour at the same moment (and pulses with them when they pulse).
// Everything moves on one loop (15 s at speed 1) that has no seam. A preset is a small .viu file (JSON) in the media
// folder: it syncs like any background, and the operator changes it in Studio fundal viu (control page).
// Stability first: 30 frames a second at most, the drawing size drops by itself if the computer cannot keep up,
// nothing is drawn while the window is hidden, and a screen without WebGL simply stays black under the lyrics.

import { forSection, parseFx, pulseRate, pulse, alt, darkScene } from './lightlane.js';

export const LOOP = 15;
/** the scenes that are built along the song by themselves (uStage), without the „Din întuneric spre lumină” tick */
export const GROWS = { nastere: true, poveste: true };                                   // seconds of one loop at speed 1
export const KINDS = { divina: 'Lumina cerească', matase: 'Lumea de mătase', stea: 'Steaua Betleemului', particule: 'Particule fără sfârșit', cruce: 'Crucea de lumină', sarbatoare: 'Sărbătoarea',
  fereastra: 'Fereastra (monolog)', lumanare: 'Lumânarea (poezie)', nastere: 'Nașterea (se construiește pe cântare)', poveste: 'Mai mult decât o poveste (coroana și ieslea)' };
// where the light sits in each scene (x: −0.89 left … 0.89 right on 16:9, y: −0.5 bottom … 0.5 top)
const KIND_SRC = { divina: [0, 0.40], matase: [-0.7, 0.35], stea: [0.28, 0.30], particule: [0, 0.02], cruce: [0, 0.07], sarbatoare: [0.35, 0.28], fereastra: [0.0, 0.1], lumanare: [0, -0.2], nastere: [0.56, 0.27], poveste: [0, 0.62] };
export const DEFAULTS = Object.freeze({
  kind: 'divina', intensity: 1, speed: 1, light: 1, particles: 1, depth: 1, blur: 0, contrast: 1, brightness: 1, clean: 0.6,
  textPos: 'centru', srcX: null, srcY: null, center: 'luminos', palette: 'aur',
  rays: true, veils: true, smoke: true, sparks: true, pulse: true, sections: true, build: false, moment: 0.7, led: 0.6, quality: 'auto',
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

const num = (v, lo, hi, d) => { if (v === null || v === undefined || v === '') return d; v = Number(v); return Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
/** Any object (a .viu file, the studio's controls) → a clean preset. Old presets (only kind 'divina', center) stay as they were. */
export function cleanPreset(o = {}) {
  const d = DEFAULTS, b = (v, def) => typeof v === 'boolean' ? v : def;
  const kind = KINDS[o.kind] ? o.kind : 'divina';
  return {
    kind, v: 2,
    intensity: num(o.intensity, 0, 2, d.intensity), speed: num(o.speed, 0.1, 3, d.speed), light: num(o.light, 0, 2, d.light),
    particles: num(o.particles, 0, 3, d.particles), depth: num(o.depth, 0.3, 2, d.depth), blur: num(o.blur, 0, 1, d.blur),
    contrast: num(o.contrast, 0.6, 1.6, d.contrast), brightness: num(o.brightness, 0.2, 2, d.brightness), clean: num(o.clean, 0, 1, d.clean),
    textPos: o.textPos === 'jos' ? 'jos' : 'centru', srcX: num(o.srcX, -1, 1, null), srcY: num(o.srcY, -0.5, 0.8, null),
    center: o.center === 'liber' ? 'liber' : 'luminos', palette: PALETTES[o.palette] ? o.palette : d.palette,
    rays: b(o.rays, d.rays), veils: b(o.veils, d.veils), smoke: b(o.smoke, d.smoke), sparks: b(o.sparks, d.sparks), pulse: b(o.pulse, d.pulse),
    // the first presets (v 1) stay as they were: no sections
    sections: b(o.sections, o.v === 1 ? false : d.sections), build: b(o.build, d.build), moment: num(o.moment, 0, 1, d.moment), led: num(o.led, 0, 1, d.led),
    quality: ['auto', '4k', '1080', 'eco'].includes(o.quality) ? o.quality : d.quality,
  };
}
/** where the light is: the preset's own place, else the scene's („centru liber” lifts the light of Lumina cerească above the top edge) */
export function sourceOf(P) {
  const [x, y] = KIND_SRC[P.kind] || KIND_SRC.divina;
  return [P.srcX ?? x, P.srcY ?? (P.kind === 'divina' && P.center === 'liber' ? 0.62 : y)];
}

// ── the show: how big the moment is for a section, and what the LED bars do now ────────────────────────────────────
const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
/** 0 = silence … 1 = the big moment. Verses are calm, the chorus is light, the end explodes. */
export function sectionEnergy(label) {
  const l = fold(label); if (!l) return 0.5;
  const t = turnEnergy(label); if (t != null) return t;
  if (/^pre[\s-]?(chorus|refren)/.test(l)) return 0.55;
  if (/^(intro|inceput|outro|incheiere)/.test(l)) return 0.15;
  if (/^(verse|vers|strof|v\d)/.test(l)) return 0.3;
  if (/^(bridge|punte|pod|interlude|interludiu|instrumental|solo)/.test(l)) return 0.6;
  if (/^(chorus|refren|cor\b|c\d)/.test(l)) return 0.85;
  if (/^(final|tag|ending|end\b|coda|ultim)/.test(l)) return 1;
  return 0.5;
}
/** A spoken moment (monologue, poem, reading) turns only on these words; any other label (a name, „FINAL”) changes nothing. */
export function turnEnergy(label) {
  const l = fold(label);
  if (/^(liniste|intuneric|tacere|singuratate|inceput monolog)/.test(l)) return 0.1;
  if (/^(lumina|speranta|raspuns|cotitura)/.test(l)) return 1;
  return null;
}
/** What is on stage now, from the app's state: the section's energy and the light scene of the LED bars (the same
 *  links the lights follow: the slide's scene, the section's, the moment's, or one pressed by hand).
 *  mem remembers when the section started (the pulses count from there). */
export function stageOf(S, mem = {}, now = 0) {
  const L = S?.live || {}, it = S?.setlist?.[L.item], sc = S?.lights?.scenes || [];
  const song = it?.kind === 'song', label = it && !L.pre && !L.blank ? L.slides?.[L.slide]?.label || '' : '';
  let energy = L.blank || !it ? 0.12 : L.pre ? 0.2 : song ? (label ? sectionEnergy(label) : null) : null;   // songs by section
  if (it && !song && !L.pre && !L.blank)                                    // a spoken moment: the last „Liniște” / „Lumina” so far holds
    for (let k = L.slide ?? 0; k >= 0 && energy == null; k--) energy = turnEnergy(L.slides?.[k]?.label);
  const autoId = (it && !L.pre && it.slideLights?.[L.slide]) || (song ? forSection(it.lights, label) : '') || it?.light || '';
  const key = (L.item ?? '') + ':' + label + ':' + autoId;
  if (mem.key !== key) { mem.key = key; mem.t0 = now; mem.at = Date.now(); }
  const id = L.light?.id && (!autoId || L.light.at > mem.at) ? L.light.id : autoId;
  const z = sc.find(x => x.id === id) || null;
  const f = song && label && z && id === autoId ? parseFx(it.lightFx?.[label]) : null;
  const bpm = it?.trackBpm || it?.bpm || it?.origBpm, beats = it?.trackBeats || 4;
  const n = L.slides?.length || 0, prog = song && n && !L.pre && !L.blank ? (n > 1 ? Math.min(1, (L.slide ?? 0) / (n - 1)) : 1) : null;   // 🌟 Nașterea: how far into the song
  return { energy, prog, scene: z, other: f?.partner ? sc.find(x => x.id === f.partner) || null : null, rate: f?.rate || '',
    g: bpm ? { bar: 60 / bpm * beats, beats, off: 0 } : null, t0: mem.t0 ?? now, dark: darkScene(sc) };
}
const hexRgb = h => /^#[0-9a-f]{6}$/i.test(h || '') ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) : [0, 0, 0];
/** The LED bars at second t of the section: their colour and how much they light the cloth (0 = off). */
export function ledAt(st, t, follow = true) {
  if (!st?.scene) return { rgb: [0, 0, 0], a: 0 };
  let z = st.scene, on = true;
  if (follow && st.other) { const a = alt(t, st.g, st.rate); if (a && a.k % 2) z = st.other; }
  else if (follow && st.rate) { const p = pulse(t, st.g, pulseRate(st.rate)); if (p && !p.on) on = false; }
  if ((st.dark && z.id === st.dark.id) || /^(scen[ăa]|sala)(?![a-zăâîșț])/i.test(String(z.name || '').trim())) return { rgb: [0, 0, 0], a: 0 };   // dark, or only the stage projectors
  const rgb = hexRgb(z.color), sat = Math.max(...rgb) - Math.min(...rgb);
  return { rgb, a: (sat < 0.25 ? 0.3 : 1) * (on ? 1 : 0.12) };
}

// ── the drawing ───────────────────────────────────────────────────────────────────────────────────────────────────
const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;
const HEAD = `#version 300 es
precision highp float;
uniform vec2 R, uSrc; uniform float PH, uLight, uBright, uDens, uDepth, uContrast, uClean, uTextY, uEnergy, uPulse, uRays, uVeils, uSmoke, uParts, uSeed, uLedA, uReveal, uStage;
uniform vec3 uGold, uChamp, uAmber, uWhite, uLed;
out vec4 outc;
const float TAU = 6.2831853;
float th, E; vec3 gN;
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x), mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x), mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p, int o){ float a=.5, s=0.0; for(int i=0;i<6;i++){ if(i>=o) break; s+=a*n3(p); p=p*2.03+vec3(17.1,9.2,3.7); a*=.5; } return s; }
// a field that moves and comes back exactly to where it was after one loop: it slides along a small circle in noise space
float fl(vec2 p, float r, float sd, int o){ float t=TAU*PH+sd; return fbm(vec3(p + r*vec2(cos(t), sin(t)), sd + r*.8*sin(t)), o); }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
// 18 Dec 2026: smoothstep with the edges reversed (from big to small) is „undefined” in WebGL; most graphics cards do it
// right, some give garbage and the whole picture goes white. ss() is the same curve, defined both ways, on every card.
float ss(float a, float b, float x){ float d=b-a; d=abs(d)<1e-6?1e-6:d; float t=clamp((x-a)/d,0.0,1.0); return t*t*(3.0-2.0*t); }
float sdBox(vec2 p, vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.0))+min(max(d.x,d.y),0.0); }
float sdSeg(vec2 p, vec2 a, vec2 b){ vec2 pa=p-a, ba=b-a; float h=clamp(dot(pa,ba)/max(dot(ba,ba),1e-8),0.0,1.0); return length(pa-ba*h); }
// rays opening downwards from a light (open = how wide)
float raysDown(vec2 d, float open, float sd){
  float ang=atan(d.x,-d.y), dist=length(d);
  float rn=fl(vec2(ang*5.5,0.0),.9,uSeed+sd,4), rn2=fl(vec2(ang*17.0,3.0),.6,uSeed+sd+4.0,3);
  float r=pow(clamp(rn*1.45-.25,0.0,1.0),3.0)*3.4 + pow(clamp(rn2*1.35-.25,0.0,1.0),4.0)*2.2;
  return r*smoothstep(1.25*open,0.05,abs(ang))*exp(-dist*1.25);
}
// rays all round a light (no seam: the angle is read on a circle)
float raysAll(vec2 d, float sd){
  vec2 u=normalize(d+1e-5);
  float rn=fl(u*2.6,.7,uSeed+sd,4), rn2=fl(u*7.5+3.0,.5,uSeed+sd+4.0,3);
  return pow(clamp(rn*1.45-.25,0.0,1.0),3.0)*2.4 + pow(clamp(rn2*1.35-.25,0.0,1.0),4.0)*1.6;
}
// golden sparks coming out of a light, towards you (layers that grow and fade: no seam). → (points, out-of-focus ones)
vec2 sparks(vec2 p, vec2 src, float dens){
  float parts=0.0, bok=0.0; if (dens<=0.001) return vec2(0.0);
  for (int L=0; L<4; L++){
    float f=fract(PH*2.0+float(L)*0.25);
    float sc=0.55*exp2(f*2.2*uDepth);
    float fade=smoothstep(0.0,0.22,f)*smoothstep(1.0,0.72,f);
    vec2 q=(p-src)/sc + vec2(0.0,0.02*sin(th+float(L)));
    float cs=0.055; vec2 g=q/cs, id0=floor(g);
    for (int oy=-1; oy<=1; oy++) for (int ox=-1; ox<=1; ox++){
      vec2 id=id0+vec2(ox,oy), h=h22(id+float(L)*37.0+uSeed);
      if (h12(id*1.37+float(L)*5.1+uSeed) > 0.16*dens) continue;
      vec2 pos=id+0.15+0.7*h;
      float dd=length(g-pos)*cs*sc, sz=(0.0009+0.0015*h.y)*sc;
      float tw=0.6+0.4*sin(TAU*(PH*float(2+int(h.x*4.0))+h.x*3.0));
      parts+=(exp(-dd*dd/(sz*sz))+exp(-dd/(sz*4.5))*0.22)*tw*fade*(0.5+h.x);
      float br=sz*5.0; bok+=smoothstep(br,br*0.7,dd)*smoothstep(0.55,0.9,f)*fade*0.10*h.y;
    }
  }
  return vec2(parts,bok);
}
`;

const SCENES = {
// 01 · Lumina cerească (the first „Lumină divină”, unchanged in its look; the moment opens the rays and brings the sparks)
divina: `
float silk(vec2 p){
  vec2 d=p-uSrc; float r=length(d);
  d=rot(0.55*sin(th+r*2.2)+r*0.9)*d;
  vec2 q=d*vec2(0.9,1.25);
  float wx=fl(q*0.8+vec2(1.7,9.2),.35,uSeed+21.0,2), wy=fl(q*0.8+vec2(8.3,2.8),.35,uSeed+29.0,2);
  return fl(q*0.9+2.4*vec2(wx,wy),.25,uSeed+37.0,2);
}
vec3 scene(vec2 p){
  float pulse=1.0+uPulse*0.09*sin(th);
  float open=mix(0.6,1.08,E)*(0.80+0.20*(0.5-0.5*cos(th)));
  vec2 d=p-uSrc; float dist=length(d), ang=atan(d.x,-d.y);
  float lk=(0.45+0.75*E)*uLight;
  float ray=raysDown(d,open,3.0)*uRays;
  float shaft=exp(-ang*ang/(0.004*open))*exp(-dist*1.4)*0.5*uRays;
  float light=(ray+shaft)*pulse*lk;
  float core=(exp(-dist*16.0)*1.5+exp(-dist*4.5)*0.28+exp(-abs(d.y)*160.0)*exp(-abs(d.x)*3.0)*0.18)*pulse*uLight*(0.7+0.4*E);
  float hz=fl(p*2.2+vec2(0.0,-0.2),.5,uSeed+11.0,5), haze=pow(clamp(hz*1.5-.35,0.0,1.0),2.0)*uSmoke;
  float hz2=fl(p*0.9+vec2(4.0,1.0),.3,uSeed+15.0,4), drift=pow(clamp(hz2*1.6-.45,0.0,1.0),2.0)*uSmoke;
  float veil=0.0;
  if (uVeils>0.0){
    float f=silk(p), e=0.0015;
    float gl=max(length(vec2(silk(p+vec2(e,0.0))-f, silk(p+vec2(0.0,e))-f)/e),1e-3);
    float fr=fract(f*13.0), sd=fr/(13.0*gl);
    for (int k=0;k<5;k++){ float o=sd-0.0045*float(k)*(1.0+0.5*float(k)); veil+=exp(-o*o/(0.0017*0.0017))*(1.0-0.17*float(k)); }
    veil=veil*1.3+exp(-sd*10.0)*0.42;
    veil*=smoothstep(0.10,0.55,gl)*smoothstep(0.30,0.56,fl(p*1.3+vec2(5.1,2.7),.4,uSeed+51.0,3));
    veil*=smoothstep(0.06,0.22,dist)*exp(-dist*0.9)*uVeils;
  }
  vec2 sp=sparks(p,uSrc,uDens*(0.35+0.9*E))*uParts;
  vec3 col=mix(uGold,uWhite,clamp(light*0.35,0.0,1.0))*light*(0.32+haze*1.7);
  col+=uGold*light*drift*0.6+uAmber*(haze*0.025+drift*0.03);
  col+=uWhite*core;
  col+=uChamp*veil*(0.16+light*1.8+exp(-dist*1.2)*0.5);
  col+=mix(uAmber,uWhite,0.25)*sp.x*(0.35+light*2.0+exp(-dist*1.3)*0.8)+mix(uAmber,uGold,0.5)*sp.y;
  // the Light comes down into the world: at the big moment the shaft reaches the ground and lights it, a warm pool below
  float reach=smoothstep(0.35,1.0,E);
  col+=mix(uGold,uWhite,0.3)*exp(-abs(p.x-uSrc.x)*(70.0-40.0*reach))*smoothstep(uSrc.y,-0.5,p.y)*step(p.y,uSrc.y)*0.10*reach*uLight*uRays;
  col+=mix(uAmber,uGold,0.6)*exp(-pow((p.x-uSrc.x)/0.45,2.0)-pow((p.y+0.5)/0.09,2.0))*0.55*reach*uLight;
  return col;
}`,
// 02 · Lumea de mătase: black satin in slow waves and creases; one light runs over its folds (further at the moment)
matase: `
float H(vec2 q){
  vec2 r=rot(0.55)*q;                                                    // long folds running across, a little diagonal
  float w=fl(q*0.7,.3,uSeed+61.0,2);
  float x=r.x*3.4+2.2*w+0.35*sin(r.y*1.5+th);
  float h=0.09*sin(x+th)+0.05*sin(x*2.03+r.y*0.9-th+1.3);
  h+=0.022*sin(r.x*9.0+3.0*w+2.0*th+r.y*2.0);
  h-=0.010*abs(fl(q*2.6+vec2(3.0,1.0),.2,uSeed+67.0,3)*2.0-1.0);       // creases
  return h*(0.6+0.5*uDepth);
}
vec3 scene(vec2 p){
  float e=0.003, h=H(p), hx=H(p+vec2(e,0.0))-h, hy=H(p+vec2(0.0,e))-h;
  vec3 n=normalize(vec3(-hx/e*2.6,-hy/e*2.6,1.0)); gN=n;
  vec2 lp=uSrc+vec2(0.30*sin(th),0.10*cos(th))*(0.35+0.65*E);        // the light travels along the cloth
  vec2 tl=lp-p; float dist=length(tl), att=1.0/(1.0+dist*dist*1.6);
  vec3 L=normalize(vec3(tl/max(dist,1e-3)*0.92,0.38)), Hh=normalize(L+vec3(0.0,0.0,1.0));   // a low light: it grazes the folds
  float k=uLight*(0.5+0.8*E)*(1.0+uPulse*0.05*sin(th));
  float dif=max(dot(n,L),0.0), nh=max(dot(n,Hh),0.0);
  float spec=pow(nh,70.0)*2.2+pow(nh,12.0)*0.30;
  float rim=pow(1.0-max(n.z,0.0),2.0);
  vec3 col=uAmber*0.008*(0.6+h*3.0);
  col+=uGold*pow(dif,1.5)*att*0.55*k + mix(uGold,uChamp,0.6)*spec*att*k*1.7 + uChamp*rim*att*0.25*k;
  float hz=fl(p*1.8,.4,uSeed+71.0,4);
  col+=uGold*pow(clamp(hz*1.5-.4,0.0,1.0),2.0)*att*0.12*uSmoke*k;
  col+=uGold*raysDown(p-lp,0.7,5.0)*0.05*uRays*k*E;
  vec2 sp=sparks(p,lp,uDens*0.15)*uParts;
  col+=mix(uAmber,uWhite,0.3)*sp.x*(0.25+att*1.4)*0.6+uAmber*sp.y*0.5;
  return col;
}`,
// 03 · Steaua Betleemului: deep night, a star that grows at the moment, clouds lit on the side towards it, a far horizon
stea: `
vec3 scene(vec2 p){
  vec3 navy=vec3(0.014,0.03,0.085), deep=vec3(0.002,0.004,0.014);
  vec3 col=mix(navy*1.5,deep,smoothstep(-0.35,0.5,p.y));
  for (int i=0;i<2;i++){                                                // the small stars, two sizes
    float sc=i==0?55.0:120.0; vec2 g=p*sc, id=floor(g); float hs=h12(id+uSeed+float(i)*9.0);
    if (hs>0.9){ vec2 pos=id+0.2+0.6*h22(id+float(i)); float dd=length(g-pos);
      float tw=0.55+0.45*sin(TAU*(PH*float(1+int(hs*97.0)%3))+hs*40.0);
      col+=uWhite*(exp(-dd*dd*90.0)*1.6+exp(-dd*14.0)*0.08)*tw*(hs-0.9)*(i==0?9.0:5.0)*smoothstep(-0.3,0.05,p.y); }
  }
  vec2 d=p-uSrc; float r=length(d);
  float k=uLight*(0.5+0.9*E)*(1.0+uPulse*0.07*sin(th));
  float spikes=exp(-abs(d.x)*420.0)*exp(-abs(d.y)*mix(3.6,1.7,E)) + exp(-abs(d.y)*420.0)*exp(-abs(d.x)*mix(5.0,2.6,E))*0.7;
  vec2 dr=rot(0.785)*d; spikes+=(exp(-abs(dr.x)*650.0)*exp(-abs(dr.y)*10.0)+exp(-abs(dr.y)*650.0)*exp(-abs(dr.x)*10.0))*0.35;
  float core=exp(-r*55.0)*2.2+exp(-r*12.0)*0.45+exp(-r*3.0)*0.10;
  float ray=raysAll(d,9.0)*exp(-r*2.2)*0.32*uRays*(0.25+0.9*E);
  col+=mix(uGold,uWhite,0.55)*(core+spikes*1.2)*k+uGold*ray*k;
  for (int i=0;i<2;i++){ float fi=float(i);                            // clouds: two layers, the near one moves more
    vec2 q=vec2(p.x*(1.3+fi*0.6),p.y*(3.2+fi))+vec2(fi*7.0,fi*3.0);
    float c=fl(q,(.22+0.18*uDepth)*(1.0+fi),uSeed+81.0+fi*10.0,5);
    float dens=smoothstep(0.45,0.8,c)*smoothstep(0.30-fi*0.15,-0.10-fi*0.12,p.y)*uSmoke;
    float lit=clamp(exp(-length(p-uSrc)*1.9)*k*1.3,0.0,1.0);
    vec3 cc=mix(navy*2.4+vec3(0.015,0.02,0.04),uGold*0.75,lit)*(0.55+0.6*c);
    cc+=uChamp*smoothstep(0.5,0.62,c)*(1.0-smoothstep(0.62,0.8,c))*lit*0.35;
    col=mix(col,cc,dens*(0.85-fi*0.2));
  }
  float hy=-0.36+0.025*sin(p.x*3.1+1.0)+0.012*sin(p.x*7.3);           // the horizon: a warm line, dark land under it
  col+=mix(uAmber,uGold,0.5)*exp(-abs(p.y-hy)*14.0)*0.10*(0.5+0.6*E);
  col=mix(col,deep*0.3,smoothstep(hy,hy-0.008,p.y));
  // the Incarnation: under the star, on the horizon, a small stable; its light comes down there, a warm light in its door
  vec2 sb=p-vec2(uSrc.x,hy-0.004);
  float roofY=0.05+0.03*(1.0-clamp(abs(sb.x)/0.085,0.0,1.0));
  float stable=step(abs(sb.x),0.075)*step(0.0,sb.y)*step(sb.y,roofY);
  col=mix(col,deep*0.25,stable);
  float door=step(abs(sb.x),0.014)*step(0.0,sb.y)*step(sb.y,0.032);
  col+=mix(uAmber,uGold,0.4)*(door*0.9+exp(-length(sb-vec2(0.0,0.016))*30.0)*0.25)*(0.4+0.8*E)*uLight;
  col+=mix(uGold,uWhite,0.4)*exp(-abs(p.x-uSrc.x)*260.0)*smoothstep(uSrc.y,hy,p.y)*step(hy,p.y)*step(p.y,uSrc.y)*0.18*k;   // the beam coming down
  vec2 sp=sparks(p,uSrc,uDens*0.22)*uParts;
  col+=mix(uGold,uWhite,0.4)*sp.x*0.45;
  return col;
}`,
// 04 · Particule fără sfârșit: two ribbons of golden dust breathing in waves; at the moment they part like curtains
// round a light, and sparks fly out of it
particule: `
float ribbon(vec2 p, float k, out float glow){
  float side=k<0.5?-1.0:1.0;
  float opn=exp(-pow((p.x-uSrc.x)*1.6,2.0))*E*0.24;
  float yc=uSrc.y+side*(0.07+opn)+(0.11+0.04*k)*sin(p.x*(2.2+0.7*k)+th+k*2.1)+0.035*sin(p.x*(5.0+1.6*k)-2.0*th+k);
  float w=0.04+0.035*(0.5+0.5*sin(th+k*3.0));
  glow=exp(-pow((p.y-yc)/w,2.0)*0.5);
  vec2 q=vec2(p.x+side*PH*2.16,(p.y-yc)/w);
  vec2 cs=vec2(0.010,0.22), g=q/cs, id0=floor(g); float s=0.0;
  for (int oy=-1;oy<=1;oy++) for (int ox=-1;ox<=1;ox++){
    vec2 id=id0+vec2(ox,oy), hid=vec2(mod(id.x,216.0),id.y);
    float yy=id.y*cs.y; if (abs(yy)>2.8) continue;
    if (h12(hid*1.31+k*3.0+uSeed)>exp(-yy*yy*0.5)*0.85*min(uDens,1.6)) continue;
    vec2 h=h22(hid+k*17.0+uSeed), pos=(id+0.15+0.7*h)*cs;
    float dd=length((q-pos)*vec2(1.0,w)), sz=0.0008+0.0018*h.y*h.y;
    float tw=0.55+0.45*sin(TAU*(PH*float(2+int(h.x*3.0))+h.x*6.0));
    s+=(exp(-dd*dd/(sz*sz))+exp(-dd/(sz*5.0))*0.10)*(0.4+h.x)*tw;
  }
  return s;
}
vec3 scene(vec2 p){
  float k=uLight*(0.5+0.8*E);
  float g0, g1, r=ribbon(p,0.0,g0)+ribbon(p,1.0,g1);
  float wave=exp(-pow(fract(0.5*(p.x+1.0)-PH*2.0)-0.5,2.0)*40.0);   // a wave of light crossing the screen
  vec3 col=mix(uGold,uWhite,0.35)*r*(0.45+1.1*k)*(1.0+wave*1.2*uRays);
  col+=uAmber*(g0+g1)*0.045*k*(1.0+wave);
  vec2 d=p-uSrc; float rr=length(d);
  col+=mix(uGold,uWhite,0.6)*(exp(-rr*30.0)*1.5+exp(-rr*6.0)*0.22)*E*E*uLight;
  col+=uGold*raysAll(d,13.0)*exp(-rr*2.5)*0.25*E*E*uRays*uLight;
  vec2 sp=sparks(p,uSrc,uDens*E*E)*uParts;
  col+=mix(uAmber,uWhite,0.3)*sp.x*(0.4+exp(-rr*1.5))+uAmber*sp.y*0.6;
  float hz=fl(p*1.6,.35,uSeed+31.0,4); col+=uGold*pow(clamp(hz*1.5-.45,0.0,1.0),2.0)*0.05*uSmoke*k;
  return col;
}`,
// 05 · Crucea de lumină: the cross is drawn by light from its heart outwards (at the start, or on „Reia”), rays behind
// it at the moment, dark clouds with lit edges, a golden sea of clouds under the horizon
cruce: `
vec3 scene(vec2 p){
  vec2 c=uSrc+vec2(0.0,0.10), q=p-c;
  float s=min(sdBox(q-vec2(0.0,-0.12),vec2(0.016,0.26)),sdBox(q,vec2(0.13,0.016)));
  float rv=uReveal, m=smoothstep(rv*0.42,rv*0.42-0.05,length(q*vec2(1.0,0.75)));
  float k=uLight*(0.5+0.8*E)*(1.0+uPulse*0.06*sin(th));
  float edge=exp(-abs(s)*520.0)*1.2+exp(-max(s,0.0)*60.0)*0.35+exp(-max(s,0.0)*9.0)*0.12;
  float cross=(edge+step(s,0.0)*0.22)*m;
  vec3 col=mix(vec3(0.012,0.009,0.012),vec3(0.0),smoothstep(-0.2,0.5,p.y));
  float lit=exp(-length(q)*2.0)*k*(0.2+0.8*rv);
  float cl=fl(vec2(p.x*1.4,p.y*2.6)+vec2(2.0,5.0),.28+0.12*uDepth,uSeed+101.0,5);
  float dens=smoothstep(0.42,0.75,cl)*smoothstep(-0.16,0.0,p.y)*uSmoke;
  vec3 cc=mix(vec3(0.016,0.014,0.018),uGold*0.7,clamp(lit,0.0,1.0))*(0.5+0.7*cl)+uChamp*smoothstep(0.5,0.6,cl)*(1.0-smoothstep(0.6,0.75,cl))*lit*0.5;
  col=mix(col,cc,dens*0.85);
  float sea=fl(vec2(p.x*2.2,p.y*7.0)+vec2(9.0,1.0),.22+0.1*uDepth,uSeed+111.0,5);
  float below=smoothstep(-0.12,-0.16,p.y);
  col=mix(col,mix(uAmber*0.05,uGold*0.9,clamp(exp((p.y+0.12)*5.0)*k*0.9,0.0,1.0))*(0.25+0.9*sea*sea),below*uSmoke);
  col+=mix(uAmber,uGold,0.5)*exp(-abs(p.y+0.13)*12.0)*0.20*k;
  col+=uGold*raysAll(q,13.0)*exp(-length(q)*1.4)*0.55*uRays*(0.15+0.9*E)*rv*k;
  col+=mix(uGold,uWhite,0.55)*cross*k*1.5;
  vec2 sp=sparks(p,c,uDens*0.45*(0.3+E))*uParts;
  col+=mix(uAmber,uWhite,0.3)*sp.x*0.6+uAmber*sp.y*0.5;
  return col;
}`,
// 06 · Sărbătoarea: soft bokeh rising in the quiet parts; at the moment bursts of golden sparks with trails and a flare
sarbatoare: `
vec3 scene(vec2 p){
  vec3 col=vec3(0.0); float k=uLight;
  vec2 q=p+vec2(0.0,-PH*1.2); vec2 g=q/0.12, id0=floor(g);           // bokeh rising: 10 rows a loop
  for (int oy=-1;oy<=1;oy++) for (int ox=-1;ox<=1;ox++){
    vec2 id=id0+vec2(ox,oy), hid=vec2(id.x,mod(id.y,10.0)), h=h22(hid+uSeed+5.0);
    if (h12(hid*1.7+uSeed)>0.35*min(uDens,2.0)) continue;
    vec2 pos=(id+0.2+0.6*h)*0.12; float rad=0.012+0.03*h.y*uDepth, dd=length(q-pos);
    col+=mix(uAmber,uGold,h.x)*smoothstep(rad,rad*0.8,dd)*(0.08+0.08*h.x)*(0.5+0.8*E)*(0.6+0.4*sin(TAU*PH+h.x*6.0));
  }
  for (int b=0;b<3;b++){                                                  // three bursts on the loop (six at speed 1 in 15 s)
    float a=fract(PH*2.0+float(b)/3.0), n=mod(floor(PH*2.0+float(b)/3.0),2.0);
    float life=smoothstep(0.0,0.02,a)*pow(1.0-a,1.6)*(0.08+1.1*E*E)*uParts;
    if (life<0.004) continue;
    vec2 hb=h22(vec2(float(b)*7.0+n*13.0,uSeed));
    vec2 c=vec2((hb.x-0.5)*1.1,0.05+(hb.y-0.5)*0.45);
    if (length(p-c)>0.75) continue;
    float s=0.0, tt=1.0-exp(-a*4.0);
    for (int i=0;i<40;i++){
      vec2 hi=h22(vec2(float(i),float(b)*31.0+n*7.0+uSeed));
      float an=TAU*hi.x, sp=(0.16+0.26*hi.y)*(0.6+0.4*uDepth);
      vec2 dir=vec2(cos(an),sin(an)), pos=c+dir*sp*tt-vec2(0.0,0.07*a*a);
      vec2 tail=pos-(dir*sp*exp(-a*4.0)*0.22+vec2(0.0,0.015*a))-dir*0.005;
      float dd=sdSeg(p,pos,tail);
      float hd=length(p-pos);
      s+=exp(-dd*dd/(0.0016*0.0016))*(0.5+hi.y)+exp(-hd*hd/(0.0035*0.0035))*(1.0+hi.y)*1.6+exp(-hd*70.0)*0.10;
    }
    col+=mix(uGold,uWhite,0.45)*s*life*k;
    col+=uGold*exp(-length(p-c)*9.0)*exp(-a*7.0)*0.7*E*k;
    col+=mix(uAmber,uGold,0.6)*exp(-length(p-c)/(0.05+0.22*tt))*life*0.35*k;   // the warm cloud of the burst
  }
  vec2 d=p-uSrc; float r=length(d);                                     // the flare: a long streak, a core, ghosts across the screen
  float fk=k*(0.3+0.8*E)*uRays;
  col+=mix(uGold,uWhite,0.5)*(exp(-abs(d.y)*140.0)*exp(-abs(d.x)*1.4)*0.35+exp(-r*40.0)*1.2+exp(-r*7.0)*0.12)*fk;
  for (int i=1;i<4;i++){ vec2 gp=uSrc*(1.0-float(i)*0.7); float gr=0.02+0.025*float(i);
    col+=uAmber*smoothstep(gr,gr*0.6,length(p-gp))*0.05*fk; }
  col+=uGold*raysAll(d,17.0)*exp(-r*2.0)*0.18*fk;
  float hz=fl(p*1.2,.3,uSeed+121.0,4); col+=uAmber*pow(clamp(hz*1.6-.5,0.0,1.0),2.0)*0.05*uSmoke*(0.5+E);
  return col;
}`,
// 07 · Fereastra (for a monologue): a dark room, snow falling behind a window with a cross in its frame, cold moonlight
// on the floor; at the turn („Lumina”) a warm light comes into the window and fills the room through it
fereastra: `
vec3 scene(vec2 p){
  vec2 c=uSrc, q=p-c, hs=vec2(0.19,0.15);
  float warm=smoothstep(0.15,0.9,E);
  vec3 lc=mix(vec3(0.16,0.24,0.42),mix(uAmber,uGold,0.6),warm)*uLight;
  float wb=sdBox(q,hs);
  // behind the glass: the night, the snow, and the light that comes
  vec3 win=mix(vec3(0.03,0.05,0.11),vec3(0.006,0.012,0.03),smoothstep(-0.15,0.15,q.y));
  vec2 g=(q+vec2(0.012*sin(th+q.y*9.0),PH*0.64))/0.04, id0=floor(g);  // the snow falls 16 rows a loop
  for (int oy=-1;oy<=1;oy++) for (int ox=-1;ox<=1;ox++){
    vec2 id=id0+vec2(ox,oy), hid=vec2(id.x,mod(id.y,16.0)), h=h22(hid+uSeed+3.0);
    if (h12(hid*1.9+uSeed)>0.55*min(uDens,2.0)) continue;
    float dd=length((g-id-0.2-0.6*h)*0.04), sz=0.0016+0.0024*h.y;
    win+=mix(vec3(0.7,0.78,0.9),uChamp,warm)*exp(-dd*dd/(sz*sz))*(0.35+0.4*h.x);
  }
  vec2 ls=q-vec2(0.05,0.05); float lr=length(ls);
  win+=lc*(exp(-lr*18.0)*1.4+exp(-lr*5.0)*0.35)*(0.15+0.85*warm);
  win+=mix(uGold,uWhite,0.5)*exp(-lr*70.0)*1.6*warm*uLight;
  win+=uGold*raysAll(ls,23.0)*exp(-lr*4.0)*0.35*warm*uRays*uLight;
  // the frame: a cross of wood in the window, and its edge
  float fr=max(step(min(abs(q.x),abs(q.y-0.02)),0.0055),step(-0.012,wb));
  vec3 col=mix(win,vec3(0.004),fr);
  // the room: the wall glows round the window, the light falls through it onto the floor (the cross is its shadow)
  vec3 room=vec3(0.006,0.006,0.008)+lc*0.10*exp(-max(wb,0.0)*7.0);
  float sdn=c.y-hs.y-p.y;
  if (sdn>0.0){
    float x0=p.x-c.x+sdn*0.42, wide=hs.x*(1.0+sdn*0.6);
    float beam=smoothstep(wide,wide-0.03,abs(x0))*exp(-sdn*1.2);
    beam*=1.0-0.85*smoothstep(0.012*(1.0+sdn),0.004*(1.0+sdn),abs(x0));
    float hz=fl(p*vec2(2.0,1.2),.35,uSeed+131.0,4);
    float flr=smoothstep(-0.26,-0.32,p.y);
    room+=lc*beam*(0.10+0.45*hz*hz*uSmoke+flr*0.5)*(0.35+0.9*warm)*uRays;
    vec2 sp=sparks(p,c,uDens*0.35*warm)*uParts;
    room+=mix(uAmber,uWhite,0.3)*(sp.x*0.5+sp.y*0.3)*beam*3.0;
  }
  return mix(room,col,step(wb,0.0));
}`,
// 08 · Lumânarea (for a poem): one small candle in the dark, its flame trembling; at the turn its light grows and fills everything
lumanare: `
vec3 scene(vec2 p){
  vec2 c=uSrc, f=c+vec2(0.0,0.035);
  float fk=fl(vec2(0.0,3.0),.6,uSeed+141.0,3)-0.5, fk2=fl(vec2(4.0,1.0),.9,uSeed+147.0,2)-0.5;
  vec2 q=p-f; q.x-=fk*0.010*smoothstep(-0.01,0.04,q.y);                 // the tip leans and trembles
  float sz=1.25+0.3*E+0.08*fk2;
  float wv=0.0105*sz*(1.0-0.75*smoothstep(-0.008,0.040*sz,q.y)), hv=q.y>0.0?0.036*sz:0.012*sz;
  float fd=length(vec2(q.x/wv,q.y/hv));
  float flame=smoothstep(1.0,0.55,fd), core=smoothstep(0.6,0.0,length(vec2(q.x/wv,(q.y+0.004)/(hv*0.7))));
  vec3 col=vec3(0.0);
  float r=length(p-f), k=uLight*(0.35+0.25*sin(th*3.0+fk*2.0)*0.1+0.9*E);
  col+=mix(uAmber,uGold,0.4)*(exp(-r*(26.0-18.0*E))*0.55+exp(-r/(0.10+0.55*E))*0.22*E)*k;     // the light round it, small → everywhere
  col+=uGold*raysAll(p-f,151.0)*exp(-r*(5.0-2.5*E))*0.25*E*E*uRays*uLight;
  // the candle: wax lit from above, a dark wick
  vec2 cb=p-(c-vec2(0.0,0.09));
  float wax=step(sdBox(cb,vec2(0.024,0.085)),0.0);
  vec3 wc=mix(uChamp,uAmber,0.35)*(0.03+0.45*exp(-(0.085-cb.y)*16.0))*(0.6+0.4*smoothstep(0.024,0.0,abs(cb.x)))*k;
  col=mix(col,wc,wax);
  col=mix(col,vec3(0.02),step(abs(p.x-c.x),0.0012)*step(c.y-0.004,p.y)*step(p.y,c.y+0.012));
  vec3 fcol=mix(mix(uAmber,uGold,0.5),uWhite,core)*1.6+vec3(0.0,0.05,0.25)*smoothstep(0.0,-0.01,q.y)*(1.0-core);
  col+=fcol*flame*uLight;
  vec2 sp=sparks(p,f,uDens*0.4*E*E)*uParts;
  col+=mix(uAmber,uWhite,0.3)*(sp.x*0.6+sp.y*0.4);
  float hz=fl(p*1.4,.3,uSeed+157.0,4); col+=uAmber*pow(clamp(hz*1.5-.45,0.0,1.0),2.0)*exp(-r*2.0)*0.06*uSmoke*k;
  return col;
}`,
// 09 · Nașterea (17 Dec 2026, „O, cine este acest copil”): the scene is built along the song, one step at a time (uStage 0–6):
// 1 the night sky and its stars · 2 the hills out of the mist · 3 the cave's arch drawn by light · 4 the manger with its
// white cloth · 5 the star lights up and its beam comes down on the manger · 6 a warm light fills the cave. Our own drawing.
nastere: `
vec3 scene(vec2 p){
  float S1=smoothstep(0.0,1.0,uStage), S2=smoothstep(1.0,2.0,uStage), S3=smoothstep(2.0,3.0,uStage), S4=smoothstep(3.0,4.0,uStage),
        S5=smoothstep(4.0,4.8,uStage), SB=smoothstep(4.4,5.3,uStage), S6=smoothstep(5.0,6.0,uStage);
  vec3 ink=vec3(0.006,0.005,0.030), night=vec3(0.048,0.040,0.165), vio=vec3(0.20,0.11,0.42), lav=vec3(0.55,0.50,0.95);
  vec3 col=mix(night*1.35,ink,smoothstep(-0.25,0.55,p.y));
  float neb=fl(p*vec2(1.5,2.3)+vec2(3.0,1.0),.25,uSeed+11.0,5);
  col+=vio*pow(clamp(neb*1.6-.55,0.0,1.0),1.5)*0.6*(0.25+0.75*S1);
  for (int i=0;i<2;i++){
    float sc=i==0?46.0:105.0; vec2 g=p*sc, id=floor(g); float hs=h12(id+uSeed+float(i)*9.0);
    if (hs>0.87){ vec2 pos=id+0.2+0.6*h22(id+float(i)); float dd=length(g-pos);
      float on=clamp(S1*1.25-(hs-0.87)/0.13,0.0,1.0);
      float tw=0.55+0.45*sin(TAU*(PH*float(1+int(hs*97.0)%3))+hs*40.0);
      col+=uWhite*(exp(-dd*dd*80.0)*1.5+exp(-dd*12.0)*0.07)*tw*(hs-0.87)*(i==0?8.0:5.0)*on; }
  }
  float rise=(1.0-S2)*0.12;
  float hA=-0.13-rise+0.045*sin(p.x*2.2+0.7)+0.028*sin(p.x*5.3+2.0)+0.05*(fl(vec2(p.x*2.4,0.0),.08,uSeed+21.0,4)-0.5);
  float hB=-0.25-rise*1.3+0.035*sin(p.x*1.6+2.4)+0.022*sin(p.x*4.1);
  col+=mix(vio,lav,0.2)*exp(-abs(p.y-hA-0.02)*10.0)*0.22*S2*(0.5+0.5*fl(p*vec2(2.0,6.0),.3,uSeed+31.0,4));
  col=mix(col,mix(night*1.7,vio*0.32,0.5),S2*smoothstep(hA+0.004,hA-0.004,p.y));
  col=mix(col,night*0.9+vio*0.05,S2*smoothstep(hB+0.004,hB-0.004,p.y));
  col+=vio*0.18*exp(-abs(p.y-hB+0.03)*7.0)*S2*fl(p*vec2(1.4,5.0)+2.0,.35,uSeed+41.0,4);
  vec2 c=vec2(0.12,-0.47), q=(p-c)/vec2(0.86,0.90);
  float rn=fl(p*3.2,.12,uSeed+51.0,5), e=length(q)+(rn-0.5)*0.07, ang=atan(q.y,q.x);
  float drw=clamp(S3*4.2-(3.3-ang),0.0,1.0);
  float rock=smoothstep(0.985,1.015,e)*step(-0.15,q.y+0.2)*S3;
  vec3 rk=mix(vio*0.16,vio*0.62,0.25+0.6*fl(p*vec2(2.0,5.0)+vec2(ang*2.0,0.0),.15,uSeed+61.0,5));
  rk+=lav*0.10*exp(-max(e-1.0,0.0)*9.0)+ink;
  rk+=vio*0.25*smoothstep(0.6,0.75,fl(p*vec2(3.0,9.0),.1,uSeed+66.0,4))*smoothstep(1.25,1.0,e);
  col=mix(col,rk,rock);
  float rim=exp(-abs(e-1.0)*55.0)*drw*step(-0.12,q.y);
  vec2 sd=p-uSrc;
  float toward=0.45+0.9*exp(-length(sd)*1.6)*(0.3+S5);
  col+=mix(lav,uChamp,0.25+0.4*S6)*rim*0.55*toward;
  vec2 b1=(p-vec2(-0.78,-0.43))/vec2(0.30,0.13), b2=(p-vec2(0.84,-0.42))/vec2(0.22,0.14);
  float bo=max(smoothstep(1.02,0.96,length(b1)+(rn-0.5)*0.12),smoothstep(1.02,0.96,length(b2)+(rn-0.5)*0.12));
  vec2 bb=length(b1)<length(b2)?b1:b2;
  col=mix(col,vio*0.17+ink+lav*0.10*smoothstep(0.7,0.98,length(bb))*step(0.0,bb.y)+vio*0.08*fl(p*6.0,.1,uSeed+77.0,4),bo*S3);
  col=mix(col,ink*1.2+vio*0.05,S3*smoothstep(-0.36,-0.45,p.y)*(1.0-bo));
  vec2 mp=vec2(-0.02,-0.30), u=(p-mp)/0.15;
  u.y+=(1.0-S4)*0.25;
  float th0=0.075, leg=min(min(sdSeg(u,vec2(-0.95,-0.95),vec2(-0.35,0.28)),sdSeg(u,vec2(-0.35,-0.95),vec2(-0.95,0.28))),
                           min(sdSeg(u,vec2(0.95,-0.95),vec2(0.35,0.28)),sdSeg(u,vec2(0.35,-0.95),vec2(0.95,0.28))));
  float box=sdBox(u-vec2(0.0,0.28),vec2(1.0,0.16));
  float cbot=0.14-0.62*smoothstep(0.35,1.05,abs(u.x))*(0.8+0.2*sin(u.x*9.0+1.0))+0.05*sin(u.x*7.0);
  float cl=smoothstep(1.17,1.12,abs(u.x))*smoothstep(0.03,-0.01,u.y-0.50-0.16*exp(-u.x*u.x*2.5)-0.04*sin(u.x*5.0+0.4))*smoothstep(-0.01,0.03,u.y-cbot);
  float wood=max(smoothstep(th0,th0*0.6,leg),smoothstep(0.02,0.0,box));
  float lit=SB*(0.55+0.45*E)+S6;
  col+=vio*0.25*exp(-pow(u.x/2.2,2.0)-pow((u.y+0.95)/0.25,2.0))*S4;
  col=mix(col,vio*0.42+ink+mix(uAmber,uGold,0.5)*0.22*lit*smoothstep(-1.0,0.4,u.y),wood*S4);
  vec3 cloth=mix(vec3(0.30,0.34,0.62),vec3(0.80,0.86,1.0),clamp(0.15+0.45*u.y+0.25*lit,0.0,1.0));
  cloth*=(0.72+0.28*sin(u.x*9.0+u.y*3.0))*(0.75+0.25*fl(vec2(u.x*3.0,u.y),.15,uSeed+71.0,4));
  col=mix(col,cloth*(0.42+0.5*lit),cl*S4);
  float r=length(sd), k=uLight*S5*(0.6+0.8*E)*(1.0+uPulse*0.07*sin(th));
  float spikes=exp(-abs(sd.x)*420.0)*exp(-abs(sd.y)*mix(9.0,5.5,E))+exp(-abs(sd.y)*420.0)*exp(-abs(sd.x)*mix(10.0,6.0,E))*0.8;
  vec2 dr=rot(0.785)*sd; spikes+=(exp(-abs(dr.x)*650.0)*exp(-abs(dr.y)*12.0)+exp(-abs(dr.y)*650.0)*exp(-abs(dr.x)*12.0))*0.35;
  col+=mix(uGold,uWhite,0.5)*(exp(-r*60.0)*2.4+exp(-r*13.0)*0.45+exp(-r*3.2)*0.08+spikes*1.1)*k;
  vec2 tgt=mp+vec2(0.0,0.085), ab=tgt-uSrc; float h=clamp(dot(sd,ab)/max(dot(ab,ab),1e-4),0.0,1.0);   // the star dragged onto the manger: no division by zero
  float dist=length(sd-ab*h), w=0.012+0.075*h;
  float dust=0.6+0.8*fl(vec2(dot(sd,ab/max(length(ab),1e-3))*6.0-PH*2.0,dist*30.0),.3,uSeed+81.0,4);
  float beam=exp(-pow(dist/w,2.0))*smoothstep(0.0,0.08,h)*(1.0-smoothstep(0.92,1.02,h)*0.4)*dust;
  col+=mix(uChamp,uWhite,0.4)*beam*0.30*SB*uLight*(0.7+0.5*E)*uRays;
  vec2 g0=p-tgt; float gl0=exp(-dot(g0,g0)*35.0);
  col+=mix(uAmber,uGold,0.5)*(gl0*0.30+exp(-length(g0)*9.0)*0.08)*S6*uLight*(0.7+0.5*E);
  col+=mix(uGold,uAmber,0.4)*exp(-length(g0)*2.2)*0.05*S6;
  vec2 spk=sparks(p,tgt,uDens*0.18*S6)*uParts;
  col+=mix(uGold,uWhite,0.4)*spk.x*0.4;
  return col;
}`,

// 10 · Mai mult decât o poveste (17 Dec 2026, the concert's poster): black and gold. A beam of light from above, golden dust
// in it, straw on the floor, the manger with its cloth, and a crown of light above it. Built along the song (uStage 0–6):
// 1 dust in the dark · 2 the beam opens from above · 3 the straw floor catches the light · 4 the manger · 5 the crown comes
// down into the beam · 6 everything glows, sparks rise. Our own drawing.
poveste: `
float crownD(vec2 q){
  float band=sdBox(q-vec2(0.0,-0.10),vec2(0.62*(1.0-0.08*q.y),0.10))-0.02;
  float pts=1e3;
  for (int i=0;i<5;i++){ float fi=float(i)-2.0, x=fi*0.29, hgt=0.42-abs(fi)*0.07;
    vec2 t=vec2(x,hgt);
    float inside=step(0.0,q.y)*step(abs(q.x-x),0.11*(1.0-q.y/hgt));
    pts=min(pts,inside>0.5?-0.001:1e3);
    pts=min(pts,length(q-t-vec2(0.0,0.035))-0.045); }
  return min(band,pts);
}
vec3 scene(vec2 p){
  float S1=smoothstep(0.0,1.0,uStage), S2=smoothstep(1.0,2.0,uStage), S3=smoothstep(2.0,3.0,uStage), S4=smoothstep(3.0,4.0,uStage),
        S5=smoothstep(4.0,5.0,uStage), S6=smoothstep(5.0,6.0,uStage);
  vec3 col=vec3(0.010,0.007,0.004)*(1.0+0.6*fl(p*1.2,.2,uSeed+3.0,4));
  float k=uLight*(0.75+0.45*E)*(1.0+uPulse*0.05*sin(th));
  float bw=mix(0.02,0.30,S2)*(0.55+0.45*(0.5-p.y)), bx=abs(p.x);
  float smoke=0.55+0.9*fl(vec2(p.x*3.0,p.y*1.3-PH*1.0),.35,uSeed+13.0,5);
  float beam=exp(-pow(bx/max(bw,1e-3),2.0))*smoothstep(-0.48,0.5,p.y+0.2)*S2*smoke;
  col+=mix(uGold,uChamp,0.45)*beam*0.30*k*uRays;
  col+=mix(uGold,uWhite,0.6)*exp(-pow(p.x/0.06,2.0))*smoothstep(0.2,0.55,p.y)*0.25*S2*k;
  for (int i=0;i<3;i++){ float fi=float(i), sc=60.0+fi*55.0; vec2 g=(p+vec2(0.013*fi,-PH*(0.10+0.06*fi)))*sc, id=floor(g); float hs=h12(id+uSeed+fi*7.0);
    float inB=exp(-pow(p.x/max(bw*1.4,0.05),2.0));
    if (hs>0.972-0.14*inB*S2){ vec2 pos=id+0.2+0.6*h22(id+fi); float dd=length(g-pos);
      float tw=0.5+0.5*sin(TAU*(PH*float(1+int(hs*37.0)%3))+hs*30.0);
      col+=mix(uGold,uChamp,hs)*exp(-dd*dd*(6.0+fi*4.0))*tw*(0.35+1.1*inB*S2)*(0.35+0.65*S1)*0.75*uDens; } }
  float fy=-0.36+0.012*sin(p.x*9.0);
  float floorM=smoothstep(fy+0.01,fy-0.01,p.y);
  float straw=fl(vec2(p.x*22.0,p.y*60.0),.05,uSeed+23.0,4); straw=smoothstep(0.55,0.75,straw);
  float pool=exp(-pow(p.x/0.38,2.0)-pow((p.y-fy+0.04)/0.08,2.0));
  vec3 fl0=mix(vec3(0.02,0.012,0.005),mix(uAmber,uGold,0.5)*0.55,pool*(0.4+0.6*straw))*S3;
  col=mix(col,fl0+col*0.3,floorM*S3);
  vec2 mp=vec2(0.0,-0.30), u=(p-mp)/0.16; u.y+=(1.0-S4)*0.2;
  float leg=min(min(sdSeg(u,vec2(-0.95,-0.85),vec2(-0.35,0.25)),sdSeg(u,vec2(-0.35,-0.85),vec2(-0.95,0.25))),
                min(sdSeg(u,vec2(0.95,-0.85),vec2(0.35,0.25)),sdSeg(u,vec2(0.35,-0.85),vec2(0.95,0.25))));
  float trough=sdBox(u-vec2(0.0,0.26),vec2(1.0-0.12*(0.35-u.y),0.14));
  float hay=smoothstep(0.02,-0.02,u.y-0.40-0.10*exp(-u.x*u.x*1.5)-0.05*fl(vec2(u.x*6.0,0.0),.1,uSeed+33.0,3))*step(abs(u.x),1.08)*step(0.30,u.y);
  float cloth=smoothstep(0.03,-0.02,abs(u.x+0.05)-0.34+0.08*(0.4-u.y))*step(-0.25+0.06*sin(u.x*14.0),u.y)*step(u.y,0.42);
  float lit=0.35+0.65*S2;
  vec3 woodC=mix(vec3(0.05,0.025,0.01),mix(uAmber,uGold,0.3)*0.45,clamp(0.35+0.5*u.y,0.0,1.0))*lit*(0.8+0.4*fl(u*vec2(1.0,8.0),.05,uSeed+43.0,3));
  col=mix(col,woodC,max(smoothstep(0.07,0.045,leg),smoothstep(0.02,0.0,trough))*S4);
  col=mix(col,mix(uGold,uChamp,0.3)*(0.30+0.45*straw)*lit*(0.7+0.6*S6),hay*S4);
  col=mix(col,mix(vec3(0.45,0.38,0.26),uChamp,0.4)*(0.5+0.175*sin(u.x*12.0+u.y*2.0))*lit,cloth*S4);
  vec2 cp=vec2(0.0,mix(0.66,0.13,S5)), cq=(p-cp)/0.20;
  float cd=crownD(cq);
  float cin=smoothstep(0.02,-0.02,cd)*S5;
  vec3 gold=mix(uAmber*0.22,mix(uGold,uChamp,0.15),clamp(0.40+0.9*cq.y+0.25*sin(cq.x*6.0+th),0.0,1.3));
  col=mix(col,gold*(0.62+0.4*E),cin);
  col+=mix(uGold,uWhite,0.4)*exp(-max(cd,0.0)*14.0)*0.16*S5*k;
  col+=mix(uGold,uWhite,0.5)*exp(-pow(cq.x/0.6,2.0)-pow((cq.y+0.22)/0.05,2.0))*0.55*S5*k;
  vec2 g0=p-vec2(0.0,-0.24); col+=mix(uAmber,uGold,0.5)*exp(-dot(g0,g0)*14.0)*0.22*S6*k;
  vec2 spk=sparks(p,vec2(0.0,-0.26),uDens*0.16*S6)*uParts; col+=mix(uGold,uWhite,0.4)*spk.x*0.4;
  return col;
}`,
};

const POST = `
void main(){
  vec2 p=(gl_FragCoord.xy-0.5*R)/R.y;
  th=TAU*PH; E=uEnergy; gN=vec3(0.0,0.0,1.0);
  vec3 col=scene(p);
  // the LED bars light the cloth from below (and a little from the sides) in their colour
  if (uLedA>0.001){
    float fab=fl(vec2(p.x*2.6,p.y*1.1),.3,uSeed+91.0,3);
    float w=exp(-(p.y+0.5)*3.2)*(0.45+fab)+exp(-(0.5*R.x/R.y-abs(p.x))*5.0)*0.22*fab;
    w*=0.55+0.7*max(dot(gN,normalize(vec3(0.0,-0.8,0.6))),0.0);
    col+=uLed*w*uLedA*0.55;
    col*=mix(vec3(1.0),0.75+0.5*uLed,0.22*uLedA);
  }
  // the lyrics' place stays calm: less light and fewer effects where the text is (centre or bottom)
  float m=exp(-pow(p.x/0.62,2.0)-pow((p.y-uTextY)/0.22,2.0));
  col*=1.0-uClean*0.6*m;
  // film look: soft shoulder, highlights going to warm white, vignette, contrast, no banding
  col*=uBright;
  col=1.0-exp(-col*1.25);
  float lum=max(col.r,max(col.g,col.b));
  col=mix(col,vec3(lum)*uWhite,smoothstep(0.75,1.0,lum)*0.35);
  vec2 v=p/vec2(R.x/R.y*0.5,0.5);
  col*=1.0-0.32*dot(v*0.7,v*0.7);
  col=pow(clamp(col,0.0,1.0),vec3(1.12*uContrast));
  col+=(h12(gl_FragCoord.xy+fract(PH*97.0)*311.0)-0.5)/255.0;
  outc=vec4(clamp(col,0.0,1.0),1.0);
}`;
/** the whole fragment shader of a scene (the 4K video exporter translates the same text) */
export const shaderOf = kind => (HEAD + (SCENES[kind] || SCENES.divina) + POST).replace(/\bsmoothstep\(/g, 'ss(');   // every card the same (see ss)

const UNI = ['R', 'uSrc', 'PH', 'uLight', 'uBright', 'uDens', 'uDepth', 'uContrast', 'uClean', 'uTextY', 'uEnergy', 'uPulse', 'uRays', 'uVeils', 'uSmoke', 'uParts', 'uSeed', 'uLedA', 'uReveal', 'uStage', 'uGold', 'uChamp', 'uAmber', 'uWhite', 'uLed'];
function program(gl, kind) {
  gl._viuProgs ||= {};
  if (gl._viuProgs[kind]) { gl.useProgram(gl._viuProgs[kind].p); return gl._viuProgs[kind].U; }
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x) || 'shader'); return x; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, shaderOf(kind))); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
  if (!gl._viuBuf) { gl._viuBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, gl._viuBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl._viuBuf);
  const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(p);
  const U = {}; for (const n of UNI) U[n] = gl.getUniformLocation(p, n);
  gl._viuProgs[kind] = { p, U };
  return U;
}
/** s = the moment of the show: { energy 0–1, led [r,g,b], ledA 0–1, reveal 0–1 } */
function draw(gl, P, ph, w, h, s) {
  // 🌅 „Din întuneric spre lumină” (17 Dec 2026, the concert's idea: Lumina): every scene grows with the song like Nașterea:
  // at the first slide only a little light, a few sparks, no rays; at the last slide all of it. Between songs it holds.
  const B = P.build && !GROWS[P.kind] ? Math.min(1, Math.max(0, ((s.stage ?? 6) - 1) / 5)) : 1;
  if (B < 1) P = { ...P, light: P.light * (0.28 + 0.72 * B), particles: P.particles * (0.12 + 0.88 * B), brightness: P.brightness * (0.7 + 0.3 * B), rays: P.rays ? Math.max(0.05, B) : 0, veils: P.veils ? 0.3 + 0.7 * B : 0 };
  const U = program(gl, P.kind), c = PALETTES[P.palette] || PALETTES.aur, [sx, sy] = sourceOf(P);
  gl.viewport(0, 0, w, h);
  gl.uniform2f(U.R, w, h); gl.uniform1f(U.PH, ph); gl.uniform2f(U.uSrc, sx, sy);
  gl.uniform1f(U.uLight, P.light); gl.uniform1f(U.uBright, P.brightness); gl.uniform1f(U.uDens, P.particles); gl.uniform1f(U.uDepth, P.depth);
  gl.uniform1f(U.uContrast, P.contrast); gl.uniform1f(U.uClean, P.clean); gl.uniform1f(U.uTextY, P.textPos === 'jos' ? -0.30 : -0.04);
  gl.uniform1f(U.uEnergy, Math.min(1.4, s.energy * P.intensity)); gl.uniform1f(U.uPulse, P.pulse ? 1 : 0);
  gl.uniform1f(U.uRays, +P.rays); gl.uniform1f(U.uVeils, +P.veils); gl.uniform1f(U.uSmoke, P.smoke ? 1 : 0); gl.uniform1f(U.uParts, P.sparks ? 1 : 0);
  gl.uniform1f(U.uSeed, 1.3); gl.uniform1f(U.uLedA, s.ledA * P.led); gl.uniform3fv(U.uLed, s.led); gl.uniform1f(U.uReveal, s.reveal); gl.uniform1f(U.uStage, s.stage ?? 6);
  gl.uniform3fv(U.uGold, c.gold); gl.uniform3fv(U.uChamp, c.champ); gl.uniform3fv(U.uAmber, c.amber); gl.uniform3fv(U.uWhite, c.white);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const MAXW = { auto: 3840, '4k': 3840, '1080': 1920, eco: 1280 };
const ease = x => x * x * (3 - 2 * x);
const blurCss = P => P.blur > 0 ? `blur(${(P.blur * 1.6).toFixed(2)}vh)` : '';

/**
 * Draw a preset live into a canvas. → { set(preset), still(bool), live(state), force(test), pause(bool), seek(phase),
 *   phase(), replay(), destroy() }
 * still = true: one picture, no motion (the small preview while the hall window is open, so the motion runs only once).
 * live(S) = the app's state: the section on screen sets the moment, the LED bars give their colour.
 * force({ energy, led: '#rrggbb', rate, bpm }) = the studio's test of a moment / of the LED bars (null = back to live).
 */
export function mount(canvas, preset) {
  let P = cleanPreset(preset), stillMode = false, paused = false, raf = 0, last = 0, ph = 0, scale = 1, slow = 0, dead = false;
  let S = null, F = null, mem = {}, st = null, E = P.moment, SG = 6, sT = 6, led = [0, 0, 0], ledA = 0, rv0 = performance.now();
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
  const none = { set() {}, still() {}, live() {}, force() {}, pause() {}, seek() {}, phase: () => 0, replay() {}, destroy() {}, ok: false };
  if (!gl) return none;
  try { program(gl, P.kind); } catch (e) { console.warn('fundal viu:', e.message); return none; }
  canvas.style.filter = blurCss(P);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
  canvas.addEventListener('webglcontextrestored', () => { gl._viuProgs = null; gl._viuBuf = null; go(); });
  const size = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), cw = canvas.clientWidth || 640, ch = canvas.clientHeight || 360;
    const k = Math.min(1, MAXW[P.quality] / (cw * dpr)) * scale * (1 - 0.5 * P.blur);      // a blurred picture needs fewer pixels
    const w = Math.max(64, Math.round(cw * dpr * k)), h = Math.max(36, Math.round(ch * dpr * k));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  };
  const moment = (now, dt) => {
    const t = (now - (st?.t0 ?? now)) / 1000;
    let eT = P.moment, L = { rgb: [0, 0, 0], a: 0 };
    if (F) { eT = F.energy ?? P.moment; if (F.led) L = ledAt({ scene: { id: 'f', color: F.led, name: '' }, rate: F.rate || '', g: { bar: 240 / (F.bpm || 120), beats: 4, off: 0 }, other: null, t0: 0 }, (now - (F.t0 || 0)) / 1000, P.pulse); }
    else if (st) { if (P.sections && st.energy != null) eT = st.energy; L = ledAt(st, t, P.pulse); }
    const kE = dt ? 1 - Math.exp(-dt / 1.8) : 1;                         // the moment comes and goes in about two seconds
    E += (eT - E) * kE;
    const kA = dt ? 1 - Math.exp(-dt / (L.a > ledA ? 0.06 : 0.22)) : 1;  // the LEDs: fast on, a little slower off
    ledA += (L.a - ledA) * kA; if (L.a > 0) led = led.map((v, i) => v + (L.rgb[i] - v) * (dt ? 1 - Math.exp(-dt / 0.15) : 1));
    const rv = Math.min(1, (now - rv0) / 1000 * P.speed / 8);
    // 🌟 Nașterea grows with the song: first slide = the night sky (1), last slide = the light in the cave (6). Between songs
    // (a blank, a pause) it holds; a new song starts it again, quickly. The studio's „Moment” scrubs it (0 … 6).
    if (F) sT = (F.energy ?? P.moment) * 6; else if (st?.prog != null) sT = 1 + 5 * st.prog;
    const back = sT < SG - 0.5, kS = dt ? 1 - Math.exp(-dt / (back ? 0.6 : 2.6)) : 1;
    SG += (sT - SG) * kS;
    if (!Number.isFinite(E)) E = P.moment; if (!Number.isFinite(SG)) SG = Number.isFinite(sT) ? sT : 6; if (!Number.isFinite(sT)) sT = 6;   // 18 Dec 2026: a bad number never sticks (it made the picture white)
    if (!Number.isFinite(ledA)) ledA = 0; if (led.some(v => !Number.isFinite(v))) led = [0, 0, 0];
    return { energy: E, led, ledA, reveal: ease(rv), stage: SG };
  };
  const frame = now => {
    raf = 0; if (dead) return;
    const dt = last ? (now - last) / 1000 : 0;
    if (last && dt < 1 / 31) { raf = requestAnimationFrame(frame); return; }      // 30 frames a second is plenty for slow light
    last = now;
    if (P.quality === 'auto' && dt > 0.045 && dt < 1) { if (++slow > 20 && scale > 0.4) { scale = Math.max(0.4, scale * 0.85); slow = 0; } } else slow = Math.max(0, slow - 1);
    if (!paused) ph = (ph + Math.min(dt, 0.1) * P.speed / LOOP) % 1; if (!Number.isFinite(ph)) ph = 0;
    if (S) st = stageOf(S, mem, now);
    size(); draw(gl, P, ph, canvas.width, canvas.height, moment(now, Math.min(dt, 0.1)));
    if (!stillMode && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const go = () => { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(frame); } };
  const vis = () => { if (!document.hidden) go(); };
  document.addEventListener('visibilitychange', vis);
  go();
  return {
    ok: true,
    set(p) { const k = P.kind; P = cleanPreset(p); scale = 1; canvas.style.filter = blurCss(P); if (P.kind !== k) rv0 = performance.now(); go(); },
    still(s) { stillMode = !!s; go(); },
    live(s) { S = s || null; go(); },
    force(f) { F = f ? { ...f, t0: performance.now() } : null; go(); },
    pause(b) { paused = !!b; go(); },
    seek(x) { ph = ((Number(x) || 0) % 1 + 1) % 1; go(); },
    phase: () => ph,
    replay() { ph = 0; rv0 = performance.now(); go(); },
    destroy() { dead = true; cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', vis); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}

let shared = null;
/** One picture of a preset (a small JPEG), for the gallery and the slide thumbnails. → Promise<Blob|null> */
export async function snapshot(preset, w = 320, h = 180, at = 0.3, stage = 6) {   // stage: how far a scene that grows with the song is (0–6)
  try {
    if (!shared) { const c = document.createElement('canvas'); const gl = c.getContext('webgl2', { preserveDrawingBuffer: true, alpha: false }); if (!gl) return null; shared = { c, gl }; }
    shared.c.width = w; shared.c.height = h;
    const P = cleanPreset(preset);
    draw(shared.gl, P, at, w, h, { energy: P.moment, led: [0, 0, 0], ledA: 0, reveal: 1, stage });
    return await new Promise(ok => shared.c.toBlob(ok, 'image/jpeg', 0.8));
  } catch { return null; }
}

/** The preset inside a .viu file of the media folder. */
export async function loadPreset(name) {
  try { return cleanPreset(await fetch('/media/' + encodeURIComponent(name)).then(r => r.json())); } catch { return cleanPreset({}); }
}
