// 🔎 Before a presentation is imported: what it needs to look exactly as it was made (fonts, slide size, videos, links),
// and after: did every slide come out. No dependencies (a .pptx is a zip of XML files; zlib opens it).
import zlib from 'node:zlib';

/** The files of a zip: Map(name → () => Buffer). */
export function unzipBuffer(buf) {
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Fișierul nu e un .pptx valid (arhivă deteriorată).');
  const count = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  const out = new Map();
  for (let i = 0; i < count && p + 46 <= buf.length; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl);
    out.set(name, () => {
      const start = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28), raw = buf.subarray(start, start + size);
      return method === 8 ? zlib.inflateRawSync(raw) : Buffer.from(raw);
    });
    p += 46 + nl + xl + cl;
  }
  return out;
}

const THEME_ALIAS = /^\+(mj|mn)-(lt|ea|cs)$/;            // "+mj-lt" = the theme's heading font, "+mn-lt" = its body font
const NOT_A_FONT = /^(\+|@|$)|^(Symbol|Wingdings.*|Webdings|Marlett)$/i;

/** What a .pptx / .ppsx holds: slides (hidden ones too), size, fonts used, fonts embedded, videos, files linked from outside. */
export function analyzePptx(buf) {
  const z = unzipBuffer(buf), text = n => (z.has(n) ? z.get(n)().toString('utf8') : '');
  const pres = text('ppt/presentation.xml');
  const sz = pres.match(/<p:sldSz[^>]*cx="(\d+)"[^>]*cy="(\d+)"/);
  const w = sz ? +sz[1] : 12192000, h = sz ? +sz[2] : 6858000, r = w / h;
  const ratio = Math.abs(r - 16 / 9) < 0.02 ? '16:9' : Math.abs(r - 4 / 3) < 0.02 ? '4:3' : Math.abs(r - 16 / 10) < 0.02 ? '16:10' : r.toFixed(2) + ':1';
  // the order of the slides is the presentation's list, not the file names
  const rels = text('ppt/_rels/presentation.xml.rels'), target = {};
  for (const m of rels.matchAll(/<Relationship\b[^>]*>/g)) { const id = (m[0].match(/Id="([^"]+)"/) || [])[1], t = (m[0].match(/Target="([^"]+)"/) || [])[1]; if (id && t) target[id] = 'ppt/' + t.replace(/^\/?ppt\//, '').replace(/^\.\.\//, ''); }
  const order = [...pres.matchAll(/<p:sldId\b[^>]*r:id="([^"]+)"/g)].map(m => target[m[1]]).filter(Boolean);
  const files = order.length ? order : [...z.keys()].filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort((a, b) => +a.match(/\d+/)[0] - +b.match(/\d+/)[0]);
  const slides = files.map(f => ({ file: f, hidden: /<p:sld\b[^>]*\bshow="0"/.test(text(f)) }));
  // fonts: every typeface in slides, layouts, masters, notes-free; the theme's heading / body fonts stand for +mj / +mn
  const theme = [...z.keys()].filter(n => /^ppt\/theme\/theme\d+\.xml$/.test(n)).map(text).join('');
  const major = (theme.match(/<a:majorFont>\s*<a:latin typeface="([^"]*)"/) || [])[1] || '', minor = (theme.match(/<a:minorFont>\s*<a:latin typeface="([^"]*)"/) || [])[1] || '';
  const used = new Map();                                  // font → how many places
  for (const n of z.keys()) {
    if (!/^ppt\/(slides|slideLayouts|slideMasters)\/[^/]+\.xml$/.test(n)) continue;
    for (const m of text(n).matchAll(/<a:(latin|ea|cs|sym)\b[^>]*typeface="([^"]*)"/g)) {
      let f = m[2]; const al = f.match(THEME_ALIAS); if (al) f = al[1] === 'mj' ? major : minor;
      if (m[1] !== 'latin' && !al) continue;                // East-Asian / complex-script fallbacks are not what the slide shows
      if (!f || NOT_A_FONT.test(f)) continue;
      used.set(f, (used.get(f) || 0) + 1);
    }
  }
  for (const f of [major, minor]) if (f && !NOT_A_FONT.test(f) && !used.has(f)) used.set(f, 1);
  const embedded = [...pres.matchAll(/<p:embeddedFont>\s*<p:font typeface="([^"]+)"/g)].map(m => m[1]);
  const media = [...z.keys()].filter(n => /^ppt\/media\//.test(n));
  const videos = media.filter(n => /\.(mp4|mov|m4v|wmv|avi|mpg|mpeg|webm)$/i.test(n)).map(n => n.split('/').pop());
  const audio = media.filter(n => /\.(mp3|wav|m4a|aac|wma)$/i.test(n)).map(n => n.split('/').pop());
  const external = [];
  for (const n of z.keys()) if (/^ppt\/slides\/_rels\/.*\.rels$/.test(n))
    for (const m of text(n).matchAll(/<Relationship\b[^>]*TargetMode="External"[^>]*>/g)) {
      const t = (m[0].match(/Target="([^"]+)"/) || [])[1] || '', type = (m[0].match(/Type="[^"]*\/([^/"]+)"/) || [])[1] || '';
      if (!/hyperlink/i.test(type)) external.push(t);      // a picture / video linked from the author's own disk: it is not in the file
    }
  return { slides: slides.length, visible: slides.filter(s => !s.hidden).length, hiddenAt: slides.map((s, i) => s.hidden ? i + 1 : 0).filter(Boolean),
    size: { w, h, ratio }, fonts: [...used.keys()], embedded, videos, audio, external, mainFonts: [major, minor].filter(Boolean) };
}

/** How many pages a PDF has (good enough for the ones Keynote / PowerPoint / LibreOffice write). */
export function pdfPageCount(buf) {
  const s = buf.toString('latin1');
  const counts = [...s.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)/g), ...s.matchAll(/\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g)].map(m => +m[1]);
  if (counts.length) return Math.max(...counts);
  return (s.match(/\/Type\s*\/Page\b(?!s)/g) || []).length;
}

/** The family name written inside a .ttf / .otf (its "name" table), e.g. "Calibri"; '' if it cannot be read. */
export function fontFamilyName(buf) {
  try {
    let off = 0;
    if (buf.toString('latin1', 0, 4) === 'ttcf') off = buf.readUInt32BE(12);       // a collection: the first font
    const n = buf.readUInt16BE(off + 4);
    for (let i = 0; i < n; i++) {
      const r = off + 12 + i * 16;
      if (buf.toString('latin1', r, r + 4) !== 'name') continue;
      const t = buf.readUInt32BE(r + 8), count = buf.readUInt16BE(t + 2), strings = t + buf.readUInt16BE(t + 4);
      let best = '';
      for (let k = 0; k < count; k++) {
        const e = t + 6 + k * 12, pid = buf.readUInt16BE(e), nid = buf.readUInt16BE(e + 6), len = buf.readUInt16BE(e + 8), at = strings + buf.readUInt16BE(e + 10);
        if (nid !== 16 && nid !== 1) continue;                                          // 16 = typographic family, 1 = family
        const raw = buf.subarray(at, at + len);
        const s = pid === 1 ? raw.toString('latin1') : Buffer.from(raw).swap16().toString('utf16le');
        if (nid === 16) return s.trim(); if (!best) best = s.trim();
      }
      return best;
    }
  } catch {}
  return '';
}

/** 📝 The words of a .pptx, slide by slide: every text box with its place on the slide (in % of the slide), the size of its
 *  letters (in % of the slide height, like our screens), bold, alignment; and the speaker notes. For „Text editabil” and
 *  „Doar textul” at import, and the notes go to the preacher's phone and to the stage. */
export function pptxText(buf) {
  const z = unzipBuffer(buf), text = n => (z.has(n) ? z.get(n)().toString('utf8') : '');
  const pres = text('ppt/presentation.xml'), sz = pres.match(/<p:sldSz[^>]*cx="(\d+)"[^>]*cy="(\d+)"/);
  const W = sz ? +sz[1] : 12192000, H = sz ? +sz[2] : 6858000;
  const relsOf = f => { const r = text(f.replace(/([^/]+)$/, '_rels/$1.rels')), out = {};
    for (const m of r.matchAll(/<Relationship\b[^>]*>/g)) { const id = (m[0].match(/Id="([^"]+)"/) || [])[1], t = (m[0].match(/Target="([^"]+)"/) || [])[1], ty = (m[0].match(/Type="[^"]*\/([^/"]+)"/) || [])[1];
      if (id && t) out[id] = { type: ty, target: t.startsWith('/') ? t.slice(1) : new URL(t, 'http://x/' + f).pathname.slice(1) }; }
    return out; };
  const presRels = relsOf('ppt/presentation.xml');
  const order = [...pres.matchAll(/<p:sldId\b[^>]*r:id="([^"]+)"/g)].map(m => presRels[m[1]]?.target).filter(Boolean);
  const dec = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
  const shapes = xml => [...xml.matchAll(/<p:sp\b[\s\S]*?<\/p:sp>/g)].map(m => m[0]);
  const ph = sp => { const m = sp.match(/<p:ph\b([^>]*)\/?>/); if (!m) return null; return { type: (m[1].match(/type="([^"]+)"/) || [])[1] || 'body', idx: (m[1].match(/idx="([^"]+)"/) || [])[1] || '' }; };
  const xfrm = sp => { const o = sp.match(/<a:off x="(-?\d+)" y="(-?\d+)"\/>/), e = sp.match(/<a:ext cx="(\d+)" cy="(\d+)"\/>/); return o && e ? { x: +o[1], y: +o[2], w: +e[1], h: +e[2] } : null; };
  const where = (sp, layouts) => {                         // a placeholder without its own place takes it from the layout, then the master
    const own = xfrm(sp); if (own) return own; const p = ph(sp); if (!p) return null;
    for (const lx of layouts) for (const s2 of shapes(lx)) { const q = ph(s2); if (q && (q.type === p.type || (p.idx && q.idx === p.idx))) { const x = xfrm(s2); if (x) return x; } }
    return null;
  };
  const pct = (v, of) => Math.round(v / of * 1000) / 10;
  const slides = order.map(f => {
    const xml = text(f), rels = relsOf(f), rel = Object.values(rels);
    const layoutF = rel.find(r => r.type === 'slideLayout')?.target, layout = layoutF ? text(layoutF) : '';
    const masterF = layoutF && Object.values(relsOf(layoutF)).find(r => r.type === 'slideMaster')?.target, master = masterF ? text(masterF) : '';
    const boxes = [];
    for (const sp of shapes(xml)) {
      const paras = [...sp.matchAll(/<a:p>([\s\S]*?)<\/a:p>|<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g)].map(p => p[1] ?? p[2]);
      const lines = paras.map(p => dec([...p.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(t => t[1]).join(''))).map(l => l.replace(/\s+/g, ' ').trim());
      while (lines.length && !lines.at(-1)) lines.pop();
      if (!lines.some(Boolean)) continue;
      const box = where(sp, [layout, master]), p = ph(sp);
      const szs = [...sp.matchAll(/<a:rPr\b[^>]*\bsz="(\d+)"/g)].map(m => +m[1] / 100), pt = szs.length ? Math.max(...szs) : p?.type === 'title' || p?.type === 'ctrTitle' ? 40 : 24;
      const al = (sp.match(/<a:pPr\b[^>]*algn="(\w+)"/) || [])[1];
      boxes.push({ lines, title: !!p && /^(title|ctrTitle)$/.test(p.type), bold: /<a:rPr\b[^>]*\bb="1"/.test(sp),
        align: al === 'ctr' ? 'center' : al === 'r' ? 'right' : al === 'l' ? 'left' : (p && /title/i.test(p.type) ? 'center' : 'left'),
        size: Math.round(pt * 12700 / H * 1000) / 10,
        box: box ? { x: Math.max(0, pct(box.x, W)), y: Math.max(0, pct(box.y, H)), w: Math.min(100, pct(box.w, W)), h: Math.min(100, pct(box.h, H)) } : null });
    }
    const notesF = rel.find(r => r.type === 'notesSlide')?.target;
    const notes = notesF ? shapes(text(notesF)).filter(sp => ph(sp)?.type === 'body').map(sp => [...sp.matchAll(/<a:p\b[^>]*>([\s\S]*?)<\/a:p>/g)]
      .map(p => dec([...p[1].matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(t => t[1]).join('')).trim()).filter(Boolean).join('\n')).join('\n').trim() : '';
    return { boxes, notes, hidden: /<p:sld\b[^>]*\bshow="0"/.test(xml) };
  });
  return { size: { w: W, h: H }, slides };
}
