// 📥 B7a: people come in easily. One reader for every way a list of people arrives: pasted text, a Word file, a table from
// Excel / CSV (the export of Planning Center People, Breeze, ChurchSuite, ChurchTrac or a list kept by hand) and the people of a
// linked Planning Center account. Pure code (no files, no network): the page and the hub read lists the same way, and the page
// shows what was understood BEFORE anything is saved. Nothing here guesses a name or a number that is not written.
import { phoneKey, fold, toCsv, docxLines } from './guests-core.js';

const str = (v, n = 120) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

/** A phone number kept tidy: digits and a leading +. '' when it is not a phone at all. */
export function cleanPhone(v) {
  const s = String(v ?? '').replace(/[^\d+]/g, ''), d = s.replace(/\D/g, '');
  return d.length >= 7 && d.length <= 15 ? (s.startsWith('+') ? '+' : '') + d : '';
}

/** A pasted list (from Word, Excel, WhatsApp): one person per line, the phone anywhere in the line. */
export function parseList(text) {
  const out = [];
  for (const raw of String(text || '').split(/\r?\n/).slice(0, 3000)) {
    const line = raw.replace(/^[\s\uFEFF]*(?:\d{1,3}[.)]|[-•*–])\s+/, '').replace(/\uFEFF/g, '').trim(); if (!line) continue;
    const m = line.match(/((?:\+40|0040|0)[ .\/-]?[237]\d(?:[ .\/-]?\d){7})(?!\d)/) || line.match(/(\+?\d(?:[ .\/-]?\d){6,13})(?![ .\/-]?\d)/);   // a Romanian number first, so „0722 123 456 (15 ani)” does not swallow the age
    const phone = m ? cleanPhone(m[1]) : '';
    const rest = (m ? line.replace(m[1], ' ; ') : line).split(/[\t;,|]| [-–—] |[-–—]\s*$/).map(x => str(x)).filter(Boolean);
    let name = str(rest[0] || '', 80).replace(/[:\-–—]+$/, '').trim();
    const extra = rest.slice(1), par = name.match(/^(.*?)\s*\(([^)]*)\)\s*(.*)$/);
    if (par) { name = str(par[1] + ' ' + par[3]); if (par[2]) extra.unshift(par[2]); }                    // „Ana (de la școală)” → the bracket is a note
    if (!name || (!phone && (/^(nume|name|nr\.?|telefon|contact)/i.test(name) || /\d/.test(name) || name.split(' ').length > 4))) continue;   // titles and headers are not people
    const fi = extra.findIndex(x => /^cunoscut de /i.test(x)), friend = fi >= 0 ? str(extra.splice(fi, 1)[0].replace(/^cunoscut de /i, ''), 80) : '';
    const note = str(extra.map(x => x.replace(/^[(\s]+|[)\s]+$/g, '')).filter(Boolean).join(', '), 300);
    out.push({ name, phone, note, ...(friend ? { friend } : {}) });
  }
  return out;
}

/** A CSV text as rows of cells. The separator (comma, semicolon or tab) is read from the first line; quotes are honoured. */
export function parseCsv(text) {
  const t = String(text || '').replace(/^\uFEFF/, ''), first = t.split(/\r?\n/, 1)[0] || '';
  const count = ch => { let n = 0, q = false; for (const c of first) { if (c === '"') q = !q; else if (c === ch && !q) n++; } return n; };
  const sep = [',', ';', '\t'].map(ch => [ch, count(ch)]).sort((a, b) => b[1] - a[1])[0];
  const d = sep[1] ? sep[0] : ',', rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i];
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; continue; }
    if (c === '"' && !cell) { q = true; continue; }
    if (c === d) { row.push(cell); cell = ''; continue; }
    if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(x => x.trim())) rows.push(row); row = []; if (rows.length >= 5000) break; continue; }
    cell += c; }
  row.push(cell); if (row.some(x => x.trim())) rows.push(row);
  return rows.map(r => r.map(x => str(x, 300)));
}

/** The first sheet of an Excel file (xl/worksheets/sheet1.xml + xl/sharedStrings.xml) as rows of cells. */
export function xlsxRows(sheetXml, sharedXml = '') {
  const un = t => String(t || '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const texts = t => (t.match(/<t[ >][\s\S]*?<\/t>|<t\/>/g) || []).map(un).join('');
  const shared = (String(sharedXml).match(/<si>[\s\S]*?<\/si>|<si\/>/g) || []).map(texts);
  const col = ref => { let n = 0; for (const ch of ref.replace(/\d/g, '')) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
  const rows = [];
  for (const r of String(sheetXml || '').match(/<row[ >][\s\S]*?<\/row>/g) || []) {
    const cells = []; let k = 0;
    for (const c of r.match(/<c[ >][\s\S]*?<\/c>|<c [^>]*\/>/g) || []) {
      const ref = c.match(/\br="([A-Z]+\d+)"/)?.[1], type = c.match(/\bt="([^"]+)"/)?.[1] || '', v = c.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? '';
      const at = ref ? col(ref) : k; k = at + 1; if (at > 60) continue;
      cells[at] = str(type === 's' ? shared[Number(v)] ?? '' : type === 'inlineStr' ? texts(c) : un(v), 300); }
    const row = Array.from(cells, x => x || ''); if (row.some(Boolean)) rows.push(row); if (rows.length >= 5000) break;
  }
  return rows;
}

/** What a column of a table can be. The person sees the choice for every column and can change it before saving. */
export const FIELDS = { name: 'Numele întreg', first: 'Prenumele', last: 'Numele de familie', phone: 'Telefonul', family: 'Familia', category: 'Membru sau aparținător', note: 'Observații', skip: 'Nu o folosi' };
const HEAD = [
  ['first', /^(first ?name|given ?name|forename|prenume(le)?|nickname)$/],
  ['last', /^(last ?name|surname|family ?name|nume(le)? de familie)$/],
  ['name', /^(name|full ?name|nume(le)?( si prenume(le)?| complet| intreg)?|person|persoana)$/],
  ['phone', /(mobile|cell|phone|telefon|tel\.?|nr\.? ?(de )?tel|numar|whatsapp|contact number)/],
  ['family', /^(household( name)?|family|familia|familie|household primary contact)$/],
  ['category', /^(membership|member ?(ship)? ?(status|type)|membru|status|statut|categorie|category|tip|type)$/],
  ['note', /^(note|notes|observatii|obs\.?|comments?|mentiuni|detalii)$/],
];
/** The field of every column, read from the header row. Only the first phone column is taken; a mobile one wins. */
export function guessColumns(header = []) {
  const h = header.map(x => fold(x).replace(/[_-]+/g, ' ').trim());
  const cols = h.map(x => HEAD.find(([, re]) => re.test(x))?.[0] || 'skip');
  const phones = cols.map((c, i) => c === 'phone' ? i : -1).filter(i => i >= 0);
  if (phones.length > 1) { const best = phones.find(i => /mobile|cell|mobil/.test(h[i])) ?? phones[0]; for (const i of phones) if (i !== best) cols[i] = 'skip'; }
  const cats = cols.map((c, i) => c === 'category' ? i : -1).filter(i => i >= 0);                       // „Membership” says more than „Status” (active / inactive)
  if (cats.length > 1) { const best = cats.find(i => /member|membru|statut/.test(h[i])) ?? cats[0]; for (const i of cats) if (i !== best) cols[i] = 'skip'; }
  for (const f of ['name', 'first', 'last', 'family', 'note']) { const at = cols.map((c, i) => c === f ? i : -1).filter(i => i >= 0); for (const i of at.slice(1)) cols[i] = 'skip'; }
  if (cols.includes('first') || cols.includes('last')) { const i = cols.indexOf('name'); if (i >= 0 && cols.includes('first') && cols.includes('last')) cols[i] = 'skip'; }
  return cols;
}
/** A table has a header when its first row names at least a name column. */
export function hasHeader(rows = []) {
  const head = rows[0] || [], c = guessColumns(head); if (head.length < 2 || !(c.includes('name') || c.includes('first') || c.includes('last'))) return false;
  const body = rows.slice(1); return body.length > 0 && body.filter(r => r.filter(Boolean).length >= 2 || r.length === head.length).length >= body.length * 0.7;   // a plain list under a title line is not a table
}
const MEMBER = /^(member|membru|membri|voluntar|lider|da|yes|activ|active|botezat)/;
/** The rows of a table as people, with the chosen field of every column. */
export function tableToPeople(rows = [], cols = []) {
  const out = [];
  for (const r of rows) {
    const get = f => { const i = cols.indexOf(f); return i >= 0 ? str(r[i]) : ''; };
    const name = str(get('name') || [get('first'), get('last')].filter(Boolean).join(' '), 80); if (!name || /\d{3}/.test(name)) continue;
    const cat = fold(get('category'));
    out.push({ name, phone: cleanPhone(get('phone')), family: str(get('family'), 60), note: str(get('note'), 300), ...(cat ? { category: MEMBER.test(cat) ? 'membru' : 'vizitator' } : {}) });
    if (out.length >= 3000) break;
  }
  return out;
}

/** Any text: a table with a header (CSV, or cells pasted from Excel) or a plain list, one person per line. */
export function readText(text) {
  const rows = parseCsv(text);
  if (hasHeader(rows)) { const cols = guessColumns(rows[0]); return { table: { header: rows[0], rows: rows.slice(1), cols }, people: tableToPeople(rows.slice(1), cols) }; }
  return { table: null, people: parseList(text).map(p => ({ name: p.name, phone: p.phone, family: '', note: [p.note, p.friend ? 'cunoscut de ' + p.friend : ''].filter(Boolean).join(', ') })) };
}
/** Rows read from an Excel sheet: with a header they are a table; without one, each row is a line of a plain list. */
export function readRows(rows = []) {
  if (hasHeader(rows)) { const cols = guessColumns(rows[0]); return { table: { header: rows[0], rows: rows.slice(1), cols }, people: tableToPeople(rows.slice(1), cols) }; }
  return readText(rows.map(r => r.filter(Boolean).join('; ')).join('\n'));
}

/** A Word file (word/document.xml). A table with a header row is read as a table; a table with one person per ROW (the name in
 *  one cell, the phone in another) is read row by row; anything else goes through the list reader (docxLines: one cell = one person). */
export function readDocx(xml) {
  const plain = t => t.replace(/<w:br[^>]*>/g, ' ').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
  const rows = (String(xml || '').match(/<w:tr[ >][\s\S]*?<\/w:tr>/g) || []).map(r => (r.match(/<w:tc>[\s\S]*?<\/w:tc>/g) || []).map(plain)).filter(r => r.some(Boolean));
  if (hasHeader(rows)) return readRows(rows);
  const phone = t => /\+?\d(?:[ .\/-]?\d){6,13}/.test(t), word = t => /\p{L}{2}/u.test(t) && !phone(t);
  if (rows.length && rows.filter(r => r.some(phone) && r.some(word)).length >= rows.length * 0.6) return readText(rows.map(r => r.filter(Boolean).join('; ')).join('\n'));
  return readText(docxLines(xml));
}

/** The same person twice: by phone first, then by name. `same` = 'phone' (surely the same), 'name' (the same name: the person
 *  decides), 'list' (twice in this very list) or ''. The hub uses the same check when it saves, so the screen never lies. */
export function markSame(list = [], existing = []) {
  const phones = new Set(existing.filter(p => p.phone).map(p => phoneKey(p.phone))), names = new Set(existing.map(p => fold(p.name)).filter(Boolean));
  const seenP = new Set(), seenN = new Set();
  return list.map(p => { const pk = p.phone ? phoneKey(p.phone) : '', nk = fold(p.name);
    const same = pk && phones.has(pk) ? 'phone' : (pk && seenP.has(pk)) || (!pk && seenN.has(nk)) ? 'list' : names.has(nk) ? 'name' : '';
    if (pk) seenP.add(pk); seenN.add(nk);
    return { ...p, same }; });
}

/** The people of a Planning Center account (People API, JSON:API pages already fetched) as people for the same review screen. */
export function pcoPeople({ data = [], included = [] } = {}) {
  const inc = new Map(included.map(x => [x.type + ':' + x.id, x])), rel = (p, k) => [].concat(p.relationships?.[k]?.data || []).map(r => inc.get(r.type + ':' + r.id)).filter(Boolean);
  const out = [];
  for (const p of data) { const a = p.attributes || {}; if (a.status && a.status !== 'active') continue;
    const name = str(a.name || [a.first_name, a.last_name].filter(Boolean).join(' '), 80); if (!name) continue;
    const ph = rel(p, 'phone_numbers').map(x => x.attributes || {}), best = ph.find(x => x.primary) || ph.find(x => /mobile/i.test(x.location || '')) || ph[0];
    const house = rel(p, 'households')[0]?.attributes?.name || '', m = fold(a.membership);
    out.push({ name, phone: cleanPhone(best?.number), family: str(house, 60), note: a.child ? 'copil' : '', ...(m ? { category: MEMBER.test(m) ? 'membru' : 'vizitator' } : {}) }); }
  return out;
}

/** Everyone, back as a CSV that Excel opens (and that this very reader takes back in). */
export function peopleCsv(people = [], step = () => '', group = () => '') {
  return toCsv([['Nume', 'Telefon', 'Familia', 'Statut', 'Grup', 'Acord', 'Observații'],
    ...people.slice().sort((a, b) => a.name.localeCompare(b.name, 'ro')).map(p => [p.name, p.phone || '', p.family || '', step(p), group(p), p.member || p.consent ? 'da' : 'nu', p.note || ''])]);
}
