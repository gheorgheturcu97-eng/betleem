// node render-4k.cjs <scenes.cjs> [names…] → seamless 12 s loops, 3840×2160, 30 fps (drawn at 2560×1440, scaled with lanczos)
const { chromium } = require('/opt/node-tools/node_modules/playwright'), { spawn } = require('child_process'), path = require('path'), fs = require('fs');
const SC = require(path.resolve(process.argv[2])), only = process.argv.slice(3), FR = +process.env.FRAMES || 360;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => { console.error('ERR', e.message); process.exit(1); });
  await p.goto('file://' + path.join(__dirname, 'shader.html')); await p.evaluate(() => setSize(2560, 1440));
  fs.mkdirSync('/tmp/mp4-4k', { recursive: true });
  for (const n of Object.keys(SC).filter(n => !only.length || only.some(o => n.includes(o)))) {
    const t0 = Date.now(), out = `/tmp/mp4-4k/${n}.mp4`;
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-vf', 'scale=3840:2160:flags=lanczos',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
    for (let f = 0; f < FR; f++) {
      const d = await p.evaluate(([s, th]) => { draw(s, th); return grab(.93); }, [SC[n], f / 360 * Math.PI * 2]);
      if (!ff.stdin.write(Buffer.from(d, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      if (f === 29) console.log(n, '30 cadre în', Math.round((Date.now() - t0) / 1000), 's');
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
    console.log('GATA', n, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB', Math.round((Date.now() - t0) / 1000) + ' s');
  }
  await b.close(); process.exit(0);
})();
