// node render.cjs draft            → every plate small, in one sheet (to look at)
// node render.cjs final [names…]   → the wide pictures, 3840×720 (left | centre | right), PNG
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const PL = { noapte: 1, raza: 2, cortina: 3, aur: 4, cer: 5, slava: 6, pace: 7, betleem: 8, ieslea: 9, pamant: 10, val: 11 };
const mode = process.argv[2] || 'draft', only = process.argv.slice(3);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 800, height: 400 } }); p.on('pageerror', e => { console.error('ERR', e.message); process.exit(1); });
  await p.goto('file://' + path.join(__dirname, 'plates.html'));
  const names = Object.keys(PL).filter(n => !only.length || only.includes(n));
  const [w, h, dir] = mode === 'draft' ? [1920, 360, 'draft'] : [3840, 720, 'plate']; fs.mkdirSync(dir, { recursive: true });
  for (const n of names) { const t0 = Date.now();
    const d = await p.evaluate(([k, w, h, png]) => { draw(k, w, h, 0.6, 1); return png ? grabPng() : grab(.92); }, [PL[n], w, h, mode !== 'draft']);
    fs.writeFileSync(`${dir}/${n}.${mode === 'draft' ? 'jpg' : 'png'}`, Buffer.from(d, 'base64')); console.log(n, Date.now() - t0, 'ms'); }
  await b.close(); process.exit(0);
})();
