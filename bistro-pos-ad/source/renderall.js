const { chromium } = require('playwright'); const { spawn } = require('child_process');
const FPS = 30, DUR = 75, TOTAL = FPS * DUR, WORKERS = 4;
async function worker(b, k) {
  const a = Math.floor(TOTAL * k / WORKERS), e = Math.floor(TOTAL * (k + 1) / WORKERS);
  const p = await b.newPage(); await p.goto('file://' + __dirname + '/index.html'); await p.evaluate(() => window.ready);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), `part${k}.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = a; f < e; f++) {
    const d = await p.evaluate(t => window.frameJPEG(t), f / FPS);
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - a) % 150 === 0) console.log(`w${k} ${f - a}/${e - a}`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
}
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  await Promise.all([...Array(WORKERS).keys()].map(k => worker(b, k)));
  await b.close(); console.log('done');
})();
