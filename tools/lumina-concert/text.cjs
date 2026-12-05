// The centre screen with words on it, the way Reverb would show them (fonts Reverb already has: Montserrat, Playfair Display, Lora).
// The words are placeholders: old Romanian carols (traditional) and two Bible verses, not the concert's own lyrics.
// node text.cjs [names…]  → text/<name>.png (1280×720)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const css = fs.readFileSync('/home/claude/betleem/apps/local-hub/public/fonts/display/display.css', 'utf8').replace(/url\(\/fonts\/display\//g, 'url(file:///home/claude/betleem/apps/local-hub/public/fonts/display/');
const T = {
  noapte:  { kind: 'title', y: 64, kicker: 'BETLEEM · CRĂCIUN 2026', title: 'Lumina a coborât în lume' },
  raza:    { y: 76, lines: ['Steaua sus răsare', 'ca o taină mare'] },
  cortina: { y: 52, lines: ['Steaua strălucește', 'și lumii vestește'] },
  aur:     { y: 72, lines: ['O, ce veste minunată!', 'În Betleem ni s-arată'] },
  cer:     { y: 74, lines: ['Astăzi s-a născut Hristos,', 'Mesia, chip luminos'] },
  slava:   { y: 80, lines: ['Lăudați și cântați', 'și vă bucurați!'] },
  pace:    { kind: 'verse', y: 40, lines: ['Lumina luminează în întuneric,', 'și întunericul n-a biruit-o.'], ref: 'IOAN 1:5' },
  betleem: { y: 41, lines: ['Că la Betleem Maria,', 'săvârșind călătoria'], shade: 1 },
  ieslea:  { y: 36, lines: ['Într-un mic sălaș, lâng-acel oraș,', 'a născut pe Mesia'] },
  pamant:  { kind: 'verse', y: 26, lines: ['Slavă lui Dumnezeu în locurile preaînalte', 'și pace pe pământ'], ref: 'LUCA 2:14' },
  val:     { y: 76, lines: ['Florile dalbe,', 'flori de măr'] },
};
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  fs.mkdirSync('text', { recursive: true });
  for (const n of (process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(T))) { const t = T[n];
    execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('plate/${n}.png'); w=im.width//3; im.crop((w,0,2*w,im.height)).save('plate/${n}-C.png')`]);
    const inner = t.kind === 'title'
      ? `<div class="kick">${t.kicker}</div><div class="title">${t.title}</div>`
      : t.kind === 'verse' ? `<div class="verse">${t.lines.join('<br>')}</div><div class="ref">${t.ref}</div>`
      : `<div class="lyr${t.shade ? ' shade' : ''}">${t.lines.join('<br>')}</div>`;
    fs.writeFileSync('_text.html', `<!doctype html><meta charset="utf-8"><style>${css}
      html,body{margin:0;width:1280px;height:720px;background:#000 url(file://${path.join(__dirname, 'plate', n + '-C.png')}) center/cover;overflow:hidden}
      .box{position:absolute;left:0;right:0;top:${t.y}%;transform:translateY(-50%);text-align:center;color:#fff8ec}
      .lyr{font:600 47px/1.28 'Montserrat',sans-serif;letter-spacing:.005em;text-shadow:0 0 26px rgba(0,0,0,.72),0 0 8px rgba(0,0,0,.55),0 2px 3px rgba(0,0,0,.45)}
      .lyr.shade{display:inline-block;padding:34px 120px;background:radial-gradient(closest-side,rgba(4,9,28,.78),rgba(4,9,28,.55) 55%,transparent)}
      .kick{font:600 15px/1 'Montserrat',sans-serif;letter-spacing:.42em;color:#f3cf8f;margin-bottom:26px;padding-left:.42em;text-shadow:0 0 14px rgba(0,0,0,.8)}
      .title{font:400 italic 64px/1.1 'Playfair Display',serif;letter-spacing:.005em;text-shadow:0 0 30px rgba(0,0,0,.7),0 2px 4px rgba(0,0,0,.4)}
      .verse{font:500 italic 39px/1.36 'Lora',serif;text-shadow:0 0 26px rgba(0,0,0,.75),0 0 8px rgba(0,0,0,.5)}
      .ref{font:600 14px/1 'Montserrat',sans-serif;letter-spacing:.40em;color:#f3cf8f;margin-top:24px;padding-left:.40em;text-shadow:0 0 14px rgba(0,0,0,.8)}
    </style><div class="box">${inner}</div>`);
    await p.goto('file://' + path.join(__dirname, '_text.html')); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
    await p.screenshot({ path: `text/${n}.png` }); }
  await b.close(); process.exit(0);
})();
