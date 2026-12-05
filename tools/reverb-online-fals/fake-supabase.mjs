// A stand-in for supabase-js, for trying Reverb online (apps/web) in a browser with no account and no real data.
// run.cjs serves this file in place of the real library; the page gets its tables from window.__FIX (made-up people only).
// It knows just what the page uses: from(table) with the usual filters, rpc(name), auth, storage, functions.
const F = () => window.__FIX;
function query(table) {
  let mode = 'select', payload = null, single = '', lim = null, rng = null; const filters = [];
  const has = (r, c) => Object.prototype.hasOwnProperty.call(r, c);
  const api = {
    select() { return api; }, order() { return api; }, limit(n) { lim = n; return api; }, range(a, b) { rng = [a, b]; return api; },
    eq(c, v) { filters.push(r => !has(r, c) || r[c] === v); return api; }, neq(c, v) { filters.push(r => !has(r, c) || r[c] !== v); return api; },
    in(c, vs) { filters.push(r => !has(r, c) || vs.includes(r[c])); return api; },
    gte() { return api; }, lte() { return api; }, gt() { return api; }, lt() { return api; }, is() { return api; }, not() { return api; }, or() { return api; }, ilike() { return api; }, contains() { return api; },
    maybeSingle() { single = 'maybe'; return api; }, single() { single = 'one'; return api; },
    update(p) { mode = 'update'; payload = p; return api; }, insert(p) { mode = 'insert'; payload = p; return api; }, upsert(p) { mode = 'insert'; payload = p; return api; }, delete() { mode = 'delete'; return api; },
    then(ok, no) {
      const T = F().tables, all = T[table] ||= []; let rows = all.filter(r => filters.every(f => f(r)));
      if (mode === 'update') { rows.forEach(r => Object.assign(r, structuredClone(payload))); (F().log ||= []).push({ table, mode, payload: structuredClone(payload) }); }
      if (mode === 'insert') { const add = [].concat(payload).map(x => ({ id: 'new-' + all.length, ...structuredClone(x) })); all.push(...add); rows = add; (F().log ||= []).push({ table, mode, payload: structuredClone(payload) }); }
      if (mode === 'delete') { T[table] = all.filter(r => !rows.includes(r)); }
      if (rng) rows = rows.slice(rng[0], rng[1] + 1); if (lim != null) rows = rows.slice(0, lim);
      const data = single ? (rows[0] ? structuredClone(rows[0]) : null) : structuredClone(rows);
      return Promise.resolve({ data, error: single === 'one' && !rows[0] ? { message: 'nu există' } : null }).then(ok, no);
    },
  };
  return api;
}
export function createClient() {
  const session = { user: { id: 'u-proba', email: 'proba@example.org' }, access_token: 'fals' };
  return {
    auth: { getSession: async () => ({ data: { session } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }), signOut: async () => ({}), verifyOtp: async () => ({ error: null }) },
    from: query,
    rpc: (name, args) => { const r = F().rpc?.[name]; (F().log ||= []).push({ rpc: name, args: structuredClone(args) }); return Promise.resolve({ data: typeof r === 'function' ? r(args) : r === undefined ? null : structuredClone(r), error: null }); },
    storage: { from: () => ({ createSignedUrl: async () => ({ data: null, error: { message: 'fals' } }), upload: async () => ({ error: { message: 'fals' } }), getPublicUrl: () => ({ data: { publicUrl: '' } }), remove: async () => ({}), list: async () => ({ data: [] }) }) },
    functions: { invoke: async () => ({ data: null, error: { message: 'fals' } }) },
    channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {},
  };
}
