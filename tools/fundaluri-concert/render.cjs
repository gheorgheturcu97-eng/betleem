// node render.cjs still            → one picture per scene (to look at)
// node render.cjs video [names…]   → the seamless loops, 1920×1080, 30 fps
const { chromium } = require('playwright'), { spawn } = require('child_process'), path = require('path'), fs = require('fs');
const SC = require('./scenes.cjs'), mode = process.argv[2] || 'still', only = process.argv.slice(3);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); p.on('pageerror', e => { console.error('ERR', e.message); process.exit(1); });
  await p.goto('file://' + path.join(__dirname, 'shader.html'));
  const names = Object.keys(SC).filter(n => !only.length || only.some(o => n.includes(o)));
  if (mode === 'still') {
    await p.evaluate(() => setSize(640, 360)); fs.mkdirSync('still', { recursive: true });
    for (const n of names) for (const [k, th] of [['a', 0.6], ['b', 3.6]]) { const d = await p.evaluate(([s, th]) => { draw(s, th); return grab(.9); }, [SC[n], th]); fs.writeFileSync(`still/${n}-${k}.jpg`, Buffer.from(d, 'base64')); }
  } else {
    const SECS = 12, FPS = 30, N = SECS * FPS; fs.mkdirSync('mp4', { recursive: true }); await p.evaluate(() => setSize(1280, 720));
    for (const n of names) {
      const t0 = Date.now(), out = `mp4/Concert-${n}.mp4`;
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=1920:1080:flags=lanczos', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '9M', '-bufsize', '18M', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-g', '60', out], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let f = 0; f < N; f++) { if (f === 60) console.log('  ', n, '60 cadre în', Math.round((Date.now() - t0) / 1000), 's'); const d = await p.evaluate(([s, th]) => { draw(s, th); return grab(.95); }, [SC[n], f / N * Math.PI * 2]); if (!ff.stdin.write(Buffer.from(d, 'base64'))) await new Promise(r => ff.stdin.once('drain', r)); }
      ff.stdin.end(); await new Promise(r => ff.on('close', r));
      console.log(n, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB', Math.round((Date.now() - t0) / 1000) + ' s');
    }
  }
  await b.close(); process.exit(0);
})();
