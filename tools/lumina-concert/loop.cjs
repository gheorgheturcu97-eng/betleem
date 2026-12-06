// node loop.cjs <name> [seconds=10] [fps=30] [height=720]  → out/loop/Lumina NN <Nume> · stânga|centru|dreapta.mp4 (1920×1080 each)
// One wide picture per frame (left | centre | right), cut in three by ffmpeg. The loop has no seam (see drawLoop).
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const PL = { noapte: [1, 'Noapte', 2], raza: [2, 'Raza', 2], cortina: [3, 'Cortina', 2], aur: [4, 'Aur', 2], cer: [5, 'Cer deschis', 1], slava: [6, 'Slava', 2], pace: [7, 'Pace', 2],
  betleem: [8, 'Betleem', 2], ieslea: [9, 'Ieslea', 2], pamant: [10, 'Peste pamant', 2], val: [11, 'Val', 1] };
const name = process.argv[2], secs = +process.argv[3] || 10, fps = +process.argv[4] || 30, H = +process.argv[5] || 720, W = Math.round(H*16/9)*3, n = Math.round(secs*fps);
const only = process.argv[6] ? +process.argv[6] : 0;          // only = number of frames (a timing test)
(async () => {
  const [k, label, turns0] = PL[name], turns = turns0 * (+process.env.MOT || 1), dir = path.join(__dirname, 'out/loop'); fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 800, height: 400 } }); p.on('pageerror', e => { console.error('ERR', e.message); process.exit(1); });
  await p.goto('file://' + path.join(__dirname, 'plates.html'));
  const base = path.join(dir, `Lumina ${String(k).padStart(2, '0')} ${label}`), w = W/3;
  const enc = s => ['-map', `[${s}]`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-pix_fmt', 'yuv420p', '-g', String(fps), '-bf', '2', '-movflags', '+faststart', '-an'];
  const ff = only ? null : spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-', '-filter_complex',
    `[0:v]split=3[a][b][c];[a]crop=${w}:${H}:0:0,scale=1920:1080:flags=lanczos[l];[b]crop=${w}:${H}:${w}:0,scale=1920:1080:flags=lanczos[m];[c]crop=${w}:${H}:${2*w}:0,scale=1920:1080:flags=lanczos[r]`,
    ...enc('l'), base + ' - stanga.mp4', ...enc('m'), base + ' - centru.mp4', ...enc('r'), base + ' - dreapta.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let f = 0; f < (only || n); f++) {
    const d = await p.evaluate(([k, W, H, f, n, turns]) => { drawLoop(k, W, H, f, n, turns, 1); return grab(.97); }, [k, W, H, f, n, turns]);
    const buf = Buffer.from(d, 'base64');
    if (ff) { if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); } else fs.writeFileSync(path.join(dir, `_${name}-${f}.jpg`), buf);
    if (f % 30 === 29 || only) console.log(name, f + 1, '/', n, Math.round((Date.now() - t0)/(f + 1)), 'ms/frame');
  }
  if (ff) { ff.stdin.end(); await new Promise(r => ff.on('close', r)); }
  console.log(name, 'gata', Math.round((Date.now() - t0)/1000), 's'); await b.close(); process.exit(0);
})();
