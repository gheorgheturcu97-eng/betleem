// 💌 Evenimente și invitați: the people outside the teams (guests met at an outreach, friends, neighbours), and for every
// event (a service of the plan) one record per person: invitation, answers, attendance, follow-up, with its history kept.
// Personal data, so it lives in its OWN file on this computer (contacte.json, mode 0600), never inside the plan: the plan is
// read by every role and travels to other computers and online; this is for leaders only and stays here.
// Team members are NOT copied here: they come from the plan at read time (id „v:<volunteer id>”); only their invitation
// preferences (category, groups, „no invitations”) are kept here. Sending stays a click of the leader in WhatsApp.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { STATUS, FOLLOW, CATEGORIES, phoneKey, phoneOk, fold, blocked } from '../public/guests-core.js';

const str = (v, n = 120) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const txt = (v, n = 1200) => String(v ?? '').replace(/\r/g, '').trim().slice(0, n);
const id = () => crypto.randomUUID();
const now = () => new Date().toISOString();
export const foldName = fold;
export { phoneKey, phoneOk };

/** A phone number kept tidy: digits and a leading +. '' when it is not a phone at all. */
export function cleanPhone(v) {
  const s = String(v ?? '').replace(/[^\d+]/g, ''), d = s.replace(/\D/g, '');
  return d.length >= 7 && d.length <= 15 ? (s.startsWith('+') ? '+' : '') + d : '';
}
const cleanGroups = g => [...new Set((Array.isArray(g) ? g : String(g || '').split(',')).map(x => str(x, 30)).filter(Boolean))].slice(0, 8);
const cleanCat = (c, d) => CATEGORIES.includes(c) ? c : d;

export function cleanContact(c = {}, old = {}) {
  return {
    id: str(c.id || old.id, 60) || id(),
    name: str(c.name ?? old.name, 80),
    phone: cleanPhone(c.phone ?? old.phone),
    source: str(c.source ?? old.source, 80),          // where we met: „Medgidia City Hope 2025”
    friend: str(c.friend ?? old.friend, 80),          // who from the church knows this person
    note: str(c.note ?? old.note, 300),
    consent: !!(c.consent ?? old.consent),            // agreed to be contacted (GDPR): without it, no message
    optOut: !!(c.optOut ?? old.optOut),               // asked not to get invitations any more
    category: cleanCat(c.category ?? old.category, 'vizitator'),
    groups: cleanGroups(c.groups ?? old.groups),
    family: str(c.family ?? old.family, 60),          // 👥 B7: the family this person belongs to (a name, to see them together)
    owner: str(c.owner ?? old.owner, 80),             // who from the church keeps in touch
    addedAt: old.addedAt || str(c.addedAt, 30) || now(),
  };
}

/** A pasted list (from Word, Excel, WhatsApp): one person per line, the phone anywhere in the line. */
export function parseList(text) {
  const out = [];
  for (const raw of String(text || '').split(/\r?\n/).slice(0, 3000)) {
    const line = raw.replace(/^[\s﻿]*(?:\d{1,3}[.)]|[-•*–])\s+/, '').replace(/﻿/g, '').trim(); if (!line) continue;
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

export function open(file) {
  let db = { contacts: [], bin: [], ch: {} };
  try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); db = { contacts: Array.isArray(j.contacts) ? j.contacts : [], bin: Array.isArray(j.bin) ? j.bin : [], ch: j.ch && typeof j.ch === 'object' ? j.ch : {} }; } catch {}
  const save = () => { fs.writeFileSync(file, JSON.stringify(db, null, 1), { mode: 0o600 }); try { fs.chmodSync(file, 0o600); } catch {} };
  const of = church => (db.ch[church || ''] ||= { prefs: {}, ev: {}, meta: {}, templates: [] });
  const same = (c, church) => (c.church || '') === (church || '');
  for (const c of db.contacts) {                         // the first shape (15 Dec 2026) kept the invitations on the person: moved to the event records
    if (!c.inv) continue;
    for (const [sid, v] of Object.entries(c.inv)) { const m = { invited: 'sent', opened: 'replied', yes: 'yes', no: 'no', came: 'yes' }[v?.status]; if (!m) continue;
      const r = ((of(c.church).ev[sid] ||= {})[c.id] ||= { status: m, hist: [{ s: m, at: v.at || now() }], sentAt: v.at || now() });
      if (v.status === 'came') r.att = { at: v.at || now(), party: 0 }; }
    delete c.inv;
  }

  /** Everyone who can be invited: the team members of the plan (never copied) and the guests. */
  function people(church, members = []) {
    const st = of(church), out = [];
    for (const v of members) { const p = st.prefs['v:' + v.id] || {};
      out.push({ id: 'v:' + v.id, name: v.name, phone: cleanPhone(v.phone), member: true, consent: true, optOut: !!p.optOut, category: cleanCat(p.category, 'membru'), groups: p.groups || [], family: p.family || '', owner: p.owner || '', note: '', source: 'Echipe' }); }
    for (const { church: _c, ...c } of db.contacts.filter(c => same(c, church))) out.push({ category: 'vizitator', groups: [], ...c });
    return out;
  }
  const rec = (st, event, pid, status = 'pending') => { const e = (st.ev[event] ||= {}); return (e[pid] ||= { status, hist: [{ s: status, at: now() }] }); };
  const setStatus = (r, s) => { if (r.status === s) return; r.status = s; (r.hist ||= []).push({ s, at: now() }); if (r.hist.length > 60) r.hist = r.hist.slice(-60);
    if (s === 'sent') r.sentAt = now(); if (['replied', 'yes', 'no'].includes(s)) r.repliedAt = now(); };

  return {
    /** one church's guests, as they travel between the coordinators' computers (16 Dec 2026) */
    exportChurch(church) { const cut = ({ church: _c, ...x }) => x;
      return structuredClone({ contacts: db.contacts.filter(x => same(x, church)).map(cut), bin: db.bin.filter(x => same(x, church)).map(cut), state: of(church) }); },
    importChurch(church, d = {}) { const L = a => (Array.isArray(a) ? a : []).filter(x => x && x.id).map(x => ({ ...x, church: church || '' }));
      db.contacts = [...db.contacts.filter(x => !same(x, church)), ...L(d.contacts)]; db.bin = [...db.bin.filter(x => !same(x, church)), ...L(d.bin)];
      const s = d.state && typeof d.state === 'object' ? d.state : {}; db.ch[church || ''] = { prefs: s.prefs || {}, ev: s.ev || {}, meta: s.meta || {}, templates: Array.isArray(s.templates) ? s.templates : [] }; save(); },
    list(church, members = []) { const st = of(church);
      return { people: people(church, members), ev: st.ev, meta: st.meta, templates: st.templates, bin: db.bin.filter(c => same(c, church)).map(c => ({ id: c.id, name: c.name })) }; },
    /** One change. Returns an error text, or '' when done. `members` = the plan's volunteers (to know who exists). */
    apply(church, op = {}, members = []) {
      const st = of(church), all = () => people(church, members), who = pid => all().find(p => p.id === pid);
      const event = str(op.event, 60), ids = (Array.isArray(op.ids) ? op.ids : op.id ? [op.id] : []).map(x => str(x, 70)).slice(0, 5000);
      switch (op.op) {
        case 'save': {
          const old = db.contacts.find(c => c.id === op.contact?.id && same(c, church));
          const c = cleanContact(op.contact, old); if (!c.name) return 'Scrie numele';
          if (!old && c.phone && all().some(p => p.phone && phoneKey(p.phone) === phoneKey(c.phone))) return 'Numărul acesta e deja în listă';
          if (old) Object.assign(old, c); else db.contacts.push({ ...c, church: church || '' });
          break;
        }
        case 'import': {
          const have = new Set(all().map(c => c.phone ? 'p' + phoneKey(c.phone) : 'n' + fold(c.name)));
          let n = 0;
          for (const x of parseList(op.text)) {
            const k = x.phone ? 'p' + phoneKey(x.phone) : 'n' + fold(x.name); if (have.has(k)) continue; have.add(k);
            db.contacts.push({ ...cleanContact({ ...x, source: op.source, friend: x.friend || op.friend, consent: !!op.consent, category: op.category }), church: church || '' }); n++;
          }
          if (!n) return 'N-am găsit oameni noi în listă (poate sunt deja).';
          break;
        }
        case 'pref': {                                     // category, groups, owner, „no invitations”: for guests and for team members
          let n = 0;
          for (const pid of ids) {
            const target = pid.startsWith('v:') ? (members.some(v => 'v:' + v.id === pid) ? (st.prefs[pid] ||= {}) : null) : db.contacts.find(c => c.id === pid && same(c, church));
            if (!target) continue; n++;
            if (op.category !== undefined) target.category = cleanCat(op.category, pid.startsWith('v:') ? 'membru' : 'vizitator');
            if (op.groups !== undefined) target.groups = cleanGroups(op.groups);
            if (op.addGroup) target.groups = cleanGroups([...(target.groups || []), op.addGroup]);
            if (op.optOut !== undefined) target.optOut = !!op.optOut;
            if (op.owner !== undefined) target.owner = str(op.owner, 80);
            if (op.family !== undefined) target.family = str(op.family, 60);
            if (op.consent !== undefined && !pid.startsWith('v:')) target.consent = !!op.consent;
          }
          if (!n) return 'Omul nu mai e în listă';
          break;
        }
        case 'select': {                                   // put people on the event's list (never twice), or take them off while nothing was sent
          if (!event) return 'Alege evenimentul';
          const ppl = all(); let n = 0, kept = 0;
          for (const pid of ids) { const p = ppl.find(x => x.id === pid); if (!p) continue;
            if (op.on === false) { const r = st.ev[event]?.[pid]; if (!r) continue; if (r.status !== 'pending' || r.att) { kept++; continue; } delete st.ev[event][pid]; n++; }
            else { if (p.optOut || !p.consent) { kept++; continue; } if (st.ev[event]?.[pid]) continue; rec(st, event, pid); n++; } }
          if (!n) return op.on === false ? (kept ? 'Cei cu invitația deja trimisă rămân în evidență.' : 'Nimic de scos') : (kept ? 'Cei fără acord sau care nu doresc invitații nu pot fi adăugați.' : 'Sunt deja pe listă.');
          break;
        }
        case 'status': {                                   // one step of the invitation, for one person or many
          if (!event) return 'Alege evenimentul'; if (!STATUS[op.status] || op.status === 'ready' || op.status === 'uninvited') return 'Stare necunoscută';
          const ppl = all(); let n = 0, why = '';
          for (const pid of ids) { const p = ppl.find(x => x.id === pid); if (!p) continue;
            if (['app', 'sent'].includes(op.status) && blocked(p)) { why = blocked(p); continue; }
            const r = rec(st, event, pid); if (op.status === 'app' && r.status !== 'pending') { n++; continue; }      // opening WhatsApp again never moves a sent invitation back
            setStatus(r, op.status); n++; }
          if (!n) return why ? `${why}: nu îi scriem.` : 'Omul nu mai e în listă';
          break;
        }
        case 'note': { if (!event || !who(ids[0])) return 'Omul nu mai e în listă'; const r = rec(st, event, ids[0], 'uninvited'); r.note = str(op.note, 300); if (op.owner !== undefined) r.owner = str(op.owner, 80); break; }
        case 'attend': {                                   // the day of the event: came (with the hour and how many came along) or not
          if (!event || !who(ids[0])) return 'Omul nu mai e în listă';
          const r = rec(st, event, ids[0], 'uninvited');
          if (op.on === false) { delete r.att; if (r.status === 'uninvited' && !r.note && !r.fu) delete st.ev[event][ids[0]]; }
          else r.att = { at: r.att?.at || now(), party: Math.min(30, Math.max(0, Math.round(Number(op.party ?? r.att?.party) || 0))), ...(r.att?.fresh ? { fresh: true } : {}) };
          break;
        }
        case 'walkin': {                                   // someone who was not on any list came: a new person, present, marked as a new visitor
          if (!event) return 'Alege evenimentul';
          const c = cleanContact({ name: op.name, phone: op.phone, source: op.source, consent: !!op.consent, category: op.category }); if (!c.name) return 'Scrie numele';
          const twin = c.phone && all().find(p => p.phone && phoneKey(p.phone) === phoneKey(c.phone));
          const pid = twin ? twin.id : (db.contacts.push({ ...c, church: church || '' }), c.id);
          const r = rec(st, event, pid, 'uninvited');
          r.att = { at: r.att?.at || now(), party: Math.min(30, Math.max(0, Math.round(Number(op.party) || 0))), ...(twin ? {} : { fresh: true }) };
          break;
        }
        case 'follow': {                                   // after the event: who keeps in touch, what was done, what is next
          if (!event || !who(ids[0])) return 'Omul nu mai e în listă';
          const r = rec(st, event, ids[0], 'uninvited'), f = op.fu || {}, was = r.fu || {};
          const fu = { status: FOLLOW[f.status] ? f.status : was.status || 'todo', owner: str(f.owner ?? was.owner, 80), note: str(f.note ?? was.note, 300), next: str(f.next ?? was.next, 120),
            at: /^\d{4}-\d{2}-\d{2}/.test(f.at || '') ? str(f.at, 10) : was.at || '', hist: was.hist || [] };
          if (fu.status !== was.status || fu.note !== was.note) fu.hist = [...fu.hist, { s: fu.status, note: fu.note, at: now() }].slice(-30);
          r.fu = fu;
          break;
        }
        case 'meta': { if (!event) return 'Alege evenimentul'; const m = (st.meta[event] ||= {});
          if (op.place !== undefined) m.place = str(op.place, 120); if (op.link !== undefined) m.link = /^https?:\/\//i.test(op.link || '') ? str(op.link, 300) : '';
          if (op.text !== undefined) m.text = txt(op.text); break; }
        case 'template': { const t = op.template || {}, name = str(t.name, 40), text = txt(t.text); if (!name || !text) return 'Scrie numele și mesajul șablonului';
          const old = st.templates.find(x => x.id === t.id); if (old) Object.assign(old, { name, text }); else st.templates.push({ id: id(), name, text }); st.templates = st.templates.slice(-30); break; }
        case 'templateDelete': st.templates = st.templates.filter(x => x.id !== op.id); break;
        case 'delete': {                                   // a guest goes to the bin, with undo; his history stays until „Șterge de tot”
          const c = db.contacts.find(x => x.id === ids[0] && same(x, church)); if (!c) return 'Omul nu mai e în listă (oamenii din echipe se șterg din Echipe)';
          db.contacts = db.contacts.filter(x => x !== c); db.bin.push({ ...c, deletedAt: now() }); db.bin = db.bin.slice(-500);
          break;
        }
        case 'restore': {
          const i = db.bin.findIndex(c => c.id === ids[0] && same(c, church)); if (i < 0) return 'Nu mai e în coș';
          const [{ deletedAt: _d, ...c }] = db.bin.splice(i, 1); db.contacts.push(c);
          break;
        }
        case 'erase': {                                    // GDPR: the person asked to be forgotten. Final: the person AND every record about him.
          const gone = new Set([...(ids.length ? db.contacts.filter(c => ids.includes(c.id) && same(c, church)) : []), ...db.bin.filter(c => (ids.length ? ids.includes(c.id) : true) && same(c, church))].map(c => c.id));
          if (!gone.size) return 'Nimic de șters';
          db.contacts = db.contacts.filter(c => !gone.has(c.id)); db.bin = db.bin.filter(c => !gone.has(c.id));
          for (const e of Object.values(st.ev)) for (const pid of gone) delete e[pid];
          break;
        }
        default: return 'Operație necunoscută';
      }
      save(); return '';
    },
  };
}
