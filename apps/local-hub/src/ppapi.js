// 🎛 Control din rețea: Reverb răspunde ca un ProPresenter 7 (API-ul lui „v1”), ca Bitfocus Companion, Stream Deck și
// alte aplicații făcute pentru ProPresenter să-l poată comanda fără setări speciale. Ideea și numele adreselor sunt din
// documentația publică a ProPresenter; codul e al nostru. Pornit doar din Setări → „Control din rețea”, pe un port ales,
// și răspunde doar calculatoarelor din rețeaua bisericii (nu internetului). Fiecare comandă trece prin aceleași reguli
// ca un buton din Live (handleMessage), deci nu poate face nimic ce un operator n-ar putea face.

const strip = l => String(l || '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();

/** The routes we answer. `ctx`: { run(cmd) → error text or '', state() → { live, setlist, macros, looks, props, slides(i), version, church } } */
export function createProApi(ctx) {
  const json = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); res.end(body === undefined ? '' : JSON.stringify(body)); };
  const ok = res => { res.writeHead(204, { 'access-control-allow-origin': '*' }); res.end(); };
  const pick = (list, key) => {          // a macro / Look by id, by name, or by its number in the list (0 = the first)
    const k = decodeURIComponent(String(key));
    return list.find(x => x.id === k) || list.find(x => x.name?.toLowerCase() === k.toLowerCase()) || (/^\d+$/.test(k) ? list[+k] : null);
  };
  const ref = (x, i) => ({ uuid: x.id, name: x.name, index: i });
  const LAYERS = { slide: [{ type: 'noText', value: true }], media: [{ type: 'background', value: '' }], props: [{ type: 'propsOff' }],
    messages: [{ type: 'message', value: '' }], announcements: [{ type: 'message', value: '' }], audio: [], video_input: [] };

  async function body(req) { let b = ''; for await (const c of req) { b += c; if (b.length > 20000) break; } try { return JSON.parse(b || 'null'); } catch { return b; } }

  return async function handle(req, res) {
    const url = new URL(req.url, 'http://x'), p = url.pathname.replace(/\/+$/, ''), m = req.method;
    if (m === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,PUT,POST,DELETE', 'access-control-allow-headers': 'content-type' }); return res.end(); }
    const S = ctx.state(), run = (...cmds) => { for (const c of cmds.flat()) { const e = ctx.run(c); if (e) return e; } return ''; };
    const done = err => err ? json(res, 400, { error: err }) : ok(res);
    let x;

    if (p === '/version') return json(res, 200, { name: S.church || 'Reverb', platform: 'mac', os_version: '', host_description: 'Reverb (ProPresenter 7 API v1)', api_version: 'v1' });
    // slides: next / previous / a slide of what is on the screens
    if (/^\/v1\/(trigger|presentation\/(active|focused))\/next(\/trigger)?$/.test(p)) return done(run({ type: 'next' }));
    if (/^\/v1\/(trigger|presentation\/(active|focused))\/previous(\/trigger)?$/.test(p)) return done(run({ type: 'prev' }));
    if ((x = p.match(/^\/v1\/presentation\/(active|focused)\/(\d+)\/trigger$/))) return done(run({ type: 'go', item: Math.max(0, S.live.item), slide: +x[2] }));
    if (/^\/v1\/presentation\/(active|focused)\/(first\/)?trigger$/.test(p)) return done(run({ type: 'go', item: Math.max(0, S.live.item), slide: 0 }));
    // the program (playlist): next / previous moment, or one by its number
    if (/^\/v1\/(trigger\/playlist\/next|playlist\/(active|focused)\/next\/trigger)$/.test(p)) return done(run({ type: 'go', item: Math.min(S.setlist.length - 1, S.live.item + 1), slide: 0 }));
    if (/^\/v1\/(trigger\/playlist\/previous|playlist\/(active|focused)\/previous\/trigger)$/.test(p)) return done(run({ type: 'go', item: Math.max(0, S.live.item - 1), slide: 0 }));
    if ((x = p.match(/^\/v1\/playlist\/(active|focused)\/(\d+)\/trigger$/))) return +x[2] < S.setlist.length ? done(run({ type: 'go', item: +x[2], slide: 0 })) : json(res, 404, { error: 'nu există' });
    // clearing: one layer, or everything
    if ((x = p.match(/^\/v1\/clear\/layer\/([a-z_]+)$/))) return LAYERS[x[1]] ? done(run(LAYERS[x[1]])) : json(res, 404, { error: 'strat necunoscut' });
    if (/^\/v1\/clear\/(all|group\/.+\/trigger)$/.test(p)) return done(run({ type: 'clearAll' }, { type: 'propsOff' }));
    // ⚡ commands (macros), Looks, Props
    if (p === '/v1/macros') return json(res, 200, S.macros.map((z, i) => ({ id: ref(z, i), color: z.color })));
    if ((x = p.match(/^\/v1\/macro\/([^/]+)\/trigger$/))) { const z = pick(S.macros, x[1]); return z ? done(run({ type: 'runMacro', id: z.id })) : json(res, 404, { error: 'nu găsesc comanda' }); }
    if (p === '/v1/looks') return json(res, 200, S.looks.map((z, i) => ({ id: ref(z, i) })));
    if ((x = p.match(/^\/v1\/look\/([^/]+)\/trigger$/))) { const z = pick(S.looks, x[1]); return z ? done(run({ type: 'applyLook', id: z.id })) : json(res, 404, { error: 'nu găsesc Look-ul' }); }
    if (p === '/v1/props') return json(res, 200, S.props.map((z, i) => ({ id: ref(z, i), is_active: !!z.on })));
    if ((x = p.match(/^\/v1\/prop\/([^/]+)\/(trigger|clear)$/))) { const z = pick(S.props, x[1]); return z ? done(run({ type: 'toggleProp', id: z.id, on: x[2] === 'trigger' })) : json(res, 404, { error: 'nu găsesc Prop-ul' }); }
    // a message on the stage / hall (text in the body), the countdown
    if (p === '/v1/stage/message') {
      if (m === 'GET') return json(res, 200, S.live.message || '');
      if (m === 'DELETE') return done(run({ type: 'message', value: '' }));
      const b = await body(req); return done(run({ type: 'message', value: String(typeof b === 'string' ? b : b?.message ?? b?.text ?? '').slice(0, 200), to: 'stage' }));
    }
    if ((x = p.match(/^\/v1\/timer\/[^/]+\/(start|stop|reset)$/))) return done(run(x[1] === 'start' ? { type: 'countdown', minutes: Number(url.searchParams.get('minutes')) || 5 } : { type: 'countdown', off: true }));
    // what is on the screens (for the buttons that show text, like in Companion)
    if (p === '/v1/status/slide') {
      const sl = ctx.slides(S.live.item) || [], cur = sl[S.live.slide], nx = sl[S.live.slide + 1];
      return json(res, 200, { current: { text: (cur?.lines || []).map(strip).join('\n'), notes: '' }, next: { text: (nx?.lines || []).map(strip).join('\n'), notes: '' } });
    }
    if (p === '/v1/presentation/active') {
      const it = S.setlist[S.live.item]; if (!it) return json(res, 200, { presentation: null });
      return json(res, 200, { presentation: { id: { uuid: it.id, name: it.title || '', index: S.live.item }, groups: [{ name: '', slides: (ctx.slides(S.live.item) || []).map(s => ({ text: (s.lines || []).map(strip).join('\n'), label: s.label || '', enabled: true })) }] } });
    }
    if (p === '/v1/presentation/slide_index') return json(res, 200, { presentation_index: S.live.item >= 0 ? { index: S.live.slide, presentation_id: { uuid: S.setlist[S.live.item]?.id, name: S.setlist[S.live.item]?.title, index: S.live.item } } : null });
    if (p === '/v1/playlists' || p === '/v1/playlist/active') return json(res, 200, [{ id: { uuid: 'program', name: 'Programul', index: 0 }, field_type: 'playlist', children: S.setlist.map((it, i) => ({ id: { uuid: it.id, name: it.title || '', index: i }, type: 'presentation' })) }]);
    if (p === '/v1/status/layers') return json(res, 200, { video_input: false, media: !!S.live.background, slide: S.live.item >= 0 && !S.live.noText && !S.live.blank, announcements: false, props: S.props.some(z => z.on), messages: !!S.live.message, audio: false });
    return json(res, 404, { error: 'Reverb nu știe această comandă ProPresenter' });
  };
}
