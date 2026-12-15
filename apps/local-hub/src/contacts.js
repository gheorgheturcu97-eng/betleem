// 💌 Invitați: people outside the teams (guests met at an outreach, friends, neighbours) and the invitations sent to them.
// Personal data, so it lives in its OWN file on this computer (contacte.json, mode 0600), never inside the plan: the plan is
// read by every role and travels to other computers and online; this list is for leaders only and stays here.
// Sending stays a click of the leader in WhatsApp (free, from his own number). Only people who agreed may be written to.
import fs from 'node:fs';
import crypto from 'node:crypto';

const str = (v, n = 120) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const id = () => crypto.randomUUID();
export const STATUSES = ['invited', 'opened', 'yes', 'no', 'came'];   // what happened with one invitation, in order
export const foldName = t => str(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** A phone number kept as the person wrote it, only tidy: digits, +, spaces. '' when it is not a phone. */
export function cleanPhone(v) {
  const s = String(v ?? '').replace(/[^\d+]/g, '');
  const d = s.replace(/\D/g, '');
  return d.length >= 7 && d.length <= 15 ? (s.startsWith('+') ? '+' : '') + d : '';
}
/** The same person written twice: same phone (Romanian 07… = +407…), or same name when there is no phone. */
export const phoneKey = p => { const d = String(p || '').replace(/\D/g, ''); return d.startsWith('0040') ? d.slice(2) : d.startsWith('0') ? '4' + d : d; };

export function cleanContact(c = {}, old = {}) {
  const inv = {};
  for (const [k, v] of Object.entries(c.inv && typeof c.inv === 'object' ? c.inv : old.inv || {}).slice(0, 200)) {
    if (!v || !STATUSES.includes(v.status)) continue;
    inv[str(k, 60)] = { status: v.status, at: str(v.at, 30) || new Date().toISOString(), ...(v.came ? { came: true } : {}) };
  }
  return {
    id: str(c.id || old.id, 60) || id(),
    name: str(c.name ?? old.name, 80),
    phone: cleanPhone(c.phone ?? old.phone),
    source: str(c.source ?? old.source, 80),          // where we met: „Medgidia City Hope 2025”
    friend: str(c.friend ?? old.friend, 80),          // who from the church knows this person
    note: str(c.note ?? old.note, 300),
    consent: !!(c.consent ?? old.consent),            // agreed to be contacted (GDPR): without it, no message
    addedAt: old.addedAt || str(c.addedAt, 30) || new Date().toISOString(),
    inv,
  };
}

/** A pasted list (from Word, Excel, WhatsApp): one person per line, the phone anywhere in the line. */
export function parseList(text) {
  const out = [];
  for (const raw of String(text || '').split(/\r?\n/).slice(0, 2000)) {
    const line = raw.replace(/^\s*(?:\d{1,3}[.)]|[-•*–])\s+/, '').trim(); if (!line) continue;
    const m = line.match(/(\+?\d[\d\s().\/-]{6,}\d)/);
    const phone = m ? cleanPhone(m[1]) : '';
    const rest = (m ? line.replace(m[1], ' ') : line).split(/[\t;,|]| - | – /).map(x => str(x)).filter(Boolean);
    const name = str(rest[0] || '', 80).replace(/[:\-–]+$/, '').trim();
    if (!name || /^(nume|name|nr\.?|telefon|contact)/i.test(name) && !phone) continue;
    out.push({ name, phone, note: str(rest.slice(1).join(', '), 300) });
  }
  return out;
}

export function open(file) {
  let db = { contacts: [], bin: [] };
  try { const j = JSON.parse(fs.readFileSync(file, 'utf8')); db = { contacts: Array.isArray(j.contacts) ? j.contacts : [], bin: Array.isArray(j.bin) ? j.bin : [] }; } catch {}
  const save = () => { fs.writeFileSync(file, JSON.stringify(db, null, 1), { mode: 0o600 }); try { fs.chmodSync(file, 0o600); } catch {} };
  const mine = church => db.contacts.filter(c => (c.church || '') === (church || ''));
  return {
    list: church => ({ contacts: mine(church).map(({ church: _c, ...c }) => c), bin: db.bin.filter(c => (c.church || '') === (church || '')).map(c => ({ id: c.id, name: c.name })) }),
    /** One change. Returns an error text, or '' when done. */
    apply(church, op = {}) {
      const find = () => db.contacts.find(c => c.id === op.id && (c.church || '') === (church || ''));
      switch (op.op) {
        case 'save': {
          const old = db.contacts.find(c => c.id === op.contact?.id && (c.church || '') === (church || ''));
          const c = cleanContact(op.contact, old); if (!c.name) return 'Scrie numele';
          if (old) Object.assign(old, c); else db.contacts.push({ ...c, church: church || '' });
          break;
        }
        case 'import': {
          const have = new Set(mine(church).map(c => c.phone ? 'p' + phoneKey(c.phone) : 'n' + foldName(c.name)));
          let n = 0;
          for (const x of parseList(op.text)) {
            const k = x.phone ? 'p' + phoneKey(x.phone) : 'n' + foldName(x.name); if (have.has(k)) continue; have.add(k);
            db.contacts.push({ ...cleanContact({ ...x, source: op.source, friend: op.friend, consent: !!op.consent }), church: church || '' }); n++;
          }
          if (!n) return 'N-am găsit oameni noi în listă (poate sunt deja).';
          break;
        }
        case 'mark': {                                    // what happened with the invitation to one service
          const c = find(); if (!c) return 'Omul nu mai e în listă';
          const sid = str(op.service, 60); if (!sid) return 'Alege evenimentul';
          if (op.status === 'none') delete c.inv[sid];
          else if (STATUSES.includes(op.status)) {
            if (op.status === 'invited' && !c.consent) return 'Nu are acordul bifat: nu îi scriem.';
            c.inv[sid] = { status: op.status, at: new Date().toISOString() };
          } else return 'Stare necunoscută';
          break;
        }
        case 'delete': {                                  // to the bin, with undo
          const c = find(); if (!c) return 'Omul nu mai e în listă';
          db.contacts = db.contacts.filter(x => x !== c); db.bin.push({ ...c, deletedAt: new Date().toISOString() }); db.bin = db.bin.slice(-500);
          break;
        }
        case 'restore': {
          const i = db.bin.findIndex(c => c.id === op.id && (c.church || '') === (church || '')); if (i < 0) return 'Nu mai e în coș';
          const [{ deletedAt: _d, ...c }] = db.bin.splice(i, 1); db.contacts.push(c);
          break;
        }
        case 'erase': {                                   // GDPR: the person asked to be forgotten. Final, only after the leader confirmed.
          const n = db.contacts.length + db.bin.length;
          db.contacts = db.contacts.filter(c => !(c.id === op.id && (c.church || '') === (church || '')));
          db.bin = db.bin.filter(c => !((op.id ? c.id === op.id : true) && (c.church || '') === (church || '')));
          if (n === db.contacts.length + db.bin.length) return 'Nimic de șters';
          break;
        }
        default: return 'Operație necunoscută';
      }
      save(); return '';
    },
  };
}

/** The numbers for the chart of one service: how many in the list, with consent, invited, opened, coming, came. */
export function funnel(contacts, serviceId) {
  const f = { total: contacts.length, consent: 0, invited: 0, opened: 0, yes: 0, no: 0, came: 0 };
  for (const c of contacts) {
    if (c.consent) f.consent++;
    const s = c.inv?.[serviceId]?.status; if (!s) continue;
    f.invited++;
    if (s === 'opened' || s === 'yes' || s === 'came') f.opened++;
    if (s === 'yes' || s === 'came') f.yes++;
    if (s === 'no') f.no++;
    if (s === 'came') f.came++;
  }
  return f;
}
