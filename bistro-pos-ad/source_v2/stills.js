const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()) });
  await p.goto('file://' + __dirname + '/index.html'); await p.evaluate(() => window.ready);
  const times = process.argv.slice(2).map(Number);
  fs.mkdirSync('stills', { recursive: true });
  for (const t of times) { const d = await p.evaluate(t => window.frameJPEG(t), t); fs.writeFileSync(`stills/t${t}.jpg`, Buffer.from(d.split(',')[1], 'base64')); }
  console.log('errors:', errs); await b.close();
})();
