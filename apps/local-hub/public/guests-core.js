// 💌 Evenimente și invitați: the rules shared by the hub and the page (pure, no DOM, no files).
// People = the team members from the plan + the guests kept in contacte.json. An event = a service from the plan.
// One record per person per event (ev[eventId][personId]); its history is kept for good.

export const CATEGORIES = ['membru', 'regulat', 'vizitator', 'tânăr', 'familie'];   // 👥 B7 (18 Dec 2026): „regulat” = comes every week, not a member yet
export const CAT_LABEL = { membru: 'Membri', regulat: 'Vin regulat', vizitator: 'Vizitatori', 'tânăr': 'Tineri', familie: 'Familii' };

// The steps of one invitation. WhatsApp opened from Reverb cannot tell us „delivered” or „read”, so those are not statuses here:
// we only keep what a leader saw with his own eyes or what the person answered.
export const STATUS = {
  pending: { label: 'În așteptare', tone: 'mute', rank: 0 },      // chosen for this event, something is missing (phone, consent)
  ready: { label: 'Pregătită', tone: 'mute', rank: 1 },           // chosen, the message can be sent
  app: { label: 'Deschisă în WhatsApp', tone: 'wait', rank: 2 },  // WhatsApp was opened with the message; nobody confirmed it left
  sent: { label: 'Trimisă', tone: 'info', rank: 3 },              // the leader confirmed he pressed Send
  noreply: { label: 'Fără răspuns', tone: 'wait', rank: 4 },
  replied: { label: 'A răspuns', tone: 'info', rank: 5 },
  no: { label: 'Refuzat', tone: 'bad', rank: 6 },
  yes: { label: 'Confirmat', tone: 'good', rank: 7 },
  uninvited: { label: 'Neinvitat', tone: 'mute', rank: -1 },      // came without an invitation (kept only with an attendance)
};
export const SENT = ['sent', 'noreply', 'replied', 'no', 'yes'];
export const ANSWERED = ['replied', 'no', 'yes'];
export const FOLLOW = { todo: 'De contactat', contacted: 'Contactat', done: 'Încheiat', none: 'Nu e nevoie' };

const digits = p => String(p || '').replace(/\D/g, '');
export const phoneOk = p => { const d = digits(p); return d.length >= 9 && d.length <= 15; };
export const phoneKey = p => { const d = digits(p); return d.startsWith('0040') ? d.slice(2) : d.startsWith('0') ? '4' + d : d; };
export const fold = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export const initials = n => String(n || '').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';

/** Why this person cannot get an invitation ('' = can). */
export function blocked(p) {
  if (p.optOut) return 'Nu dorește invitații';
  if (!p.consent) return 'Fără acord';
  if (!p.phone) return 'Fără telefon';
  if (!phoneOk(p.phone)) return 'Telefon greșit';
  return '';
}

/** The numbers of one event, only from what is recorded. */
export function stats(people, recs = {}, eventTime = 0, now = Date.now()) {
  const s = { db: people.length, eligible: 0, selected: 0, ready: 0, app: 0, sent: 0, answered: 0, yes: 0, no: 0, noreply: 0, came: 0, party: 0,
    walkins: 0, fresh: 0, noShow: 0, invitedCame: 0 };
  const past = eventTime && eventTime < now;
  for (const p of people) {
    if (!blocked(p)) s.eligible++;
    const r = recs[p.id]; if (!r) continue;
    const st = r.status;
    if (st !== 'uninvited') s.selected++;
    if (st === 'ready' || (st === 'pending' && !blocked(p))) s.ready++;
    if (st === 'app') s.app++;
    if (SENT.includes(st)) s.sent++;
    if (ANSWERED.includes(st)) s.answered++;
    if (st === 'yes') s.yes++;
    if (st === 'no') s.no++;
    if (st === 'noreply' || (st === 'sent' && past)) s.noreply++;
    if (r.att) { s.came++; s.party += Number(r.att.party) || 0; if (st === 'uninvited') s.walkins++; else s.invitedCame++; if (r.att.fresh) s.fresh++; }
    else if (st === 'yes' && past) s.noShow++;
  }
  return s;
}

/** How many events each person came to (all events): { personId: n }. */
export function attendance(ev = {}) {
  const n = {};
  for (const recs of Object.values(ev)) for (const [pid, r] of Object.entries(recs || {})) if (r.att) n[pid] = (n[pid] || 0) + 1;
  return n;
}

/** Who needs attention after an event, with the reason. Built from the records, never typed by hand. */
export function followUps(people, recs = {}, ev = {}, eventTime = 0, now = Date.now()) {
  const times = attendance(ev), past = eventTime && eventTime < now, out = [];
  for (const p of people) {
    const r = recs[p.id]; if (!r) continue;
    let why = '';
    if (r.att && (r.att.fresh || (!p.member && r.status === 'uninvited'))) why = 'Vizitator nou';
    else if (r.att && times[p.id] === 1 && !p.member) why = 'A venit prima dată';
    else if (r.att && times[p.id] > 1 && !p.member) why = `A venit de ${times[p.id]} ori`;
    else if (!r.att && r.status === 'yes' && past) why = 'A confirmat, dar nu a venit';
    else if (!r.att && (r.status === 'noreply' || r.status === 'sent') && past) why = 'Are nevoie de un nou contact';
    if (why && r.fu?.status !== 'none') out.push({ p, r, why });
  }
  return out;
}

/** The message for one person: {nume} {eveniment} {data} {ora} {loc} {link}. Unknown fields stay empty, never „undefined”. */
export function fillTemplate(text, p, e = {}) {
  const d = e.date ? new Date(e.date) : null, ok = d && !isNaN(d);
  const map = { nume: String(p?.name || '').trim().split(/\s+/)[0] || '', eveniment: e.title || '', loc: e.place || '', link: e.link || '',
    data: ok ? d.toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' }) : '', ora: ok ? d.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' }) : '' };
  return String(text || '').replace(/\{(nume|eveniment|data|ora|loc|link)\}/g, (_, k) => map[k]).replace(/[ \t]+\n/g, '\n').replace(/ {2,}/g, ' ').trim();
}
export const TEMPLATES = [
  { id: 'invitatie', name: 'Invitație', text: 'Bună, {nume}! Te invităm cu drag la „{eveniment}”, {data}, ora {ora}, la {loc}. Ne-am bucura să te vedem. Dacă vii, dă-ne un semn aici. {link}' },
  { id: 'reamintire', name: 'Reamintire', text: 'Bună, {nume}! Îți reamintim de „{eveniment}”, {data}, ora {ora}, la {loc}. Te așteptăm cu drag. Ne poți spune dacă ajungi?' },
  { id: 'multumire', name: 'Mulțumire', text: 'Bună, {nume}! Îți mulțumim că ai fost cu noi la „{eveniment}”. Ne-am bucurat să te vedem și te mai așteptăm.' },
];

/** The table as CSV (for Excel): only what is on screen, quoted. */
export function toCsv(rows) {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  return '﻿' + rows.map(r => r.map(q).join(';')).join('\r\n');
}

/** A Word file (word/document.xml) as lines for the list reader. In a table every CELL is one person (lists are often laid out in
 *  columns); the paragraphs of a cell stay together. A table with no phone at all is „names under the one who knows them”:
 *  the first row is taken as that person and written on each line as „cunoscut de …”. Header cells of a table with phones are dropped. */
export function docxLines(xml) {
  const plain = t => t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
  const paras = t => t.split(/<\/w:p>/).map(x => plain(x.replace(/<w:br[^>]*>/g, ' '))).filter(Boolean);
  const hasPhone = t => /\+?\d(?:[ .\/-]?\d){6,13}/.test(t), out = [];
  for (const part of String(xml || '').split(/(<w:tbl>[\s\S]*?<\/w:tbl>)/)) {
    if (!part.startsWith('<w:tbl>')) { out.push(...paras(part)); continue; }
    const rows = (part.match(/<w:tr[ >][\s\S]*?<\/w:tr>/g) || []).map(r => (r.match(/<w:tc>[\s\S]*?<\/w:tc>/g) || []).map(c => paras(c).join(' ')));
    const phones = rows.some(r => r.some(hasPhone));
    rows.forEach((r, i) => r.forEach((cell, k) => { if (!cell) return;
      if (phones) { if (i === 0 && !hasPhone(cell)) return; out.push(cell); }
      else if (i > 0) out.push(rows[0][k] ? `${cell}; cunoscut de ${rows[0][k]}` : cell); }));
  }
  return out.join('\n');
}

/** ⚡ etapa 12: how many new visitors came to each event ({ eventId: n }). Only the number leaves this file's data: the names
 *  stay in contacte.json, on this computer (never in the plan or online). */
export function newVisitorCounts(people = [], ev = {}) {
  const out = {};
  for (const [eid, recs] of Object.entries(ev)) { const n = followUps(people, recs || {}, ev).filter(x => ['Vizitator nou', 'A venit prima dată'].includes(x.why)).length; if (n) out[eid] = n; }
  return out;
}
