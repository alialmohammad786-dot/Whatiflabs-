// node stills.js <url> <prefix> t1 t2 ...
const { chromium } = require('playwright');
(async () => {
  const [url, pre, ...ts] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', (e) => console.log('[pageerror]', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('[err]', m.text()); });
  await p.goto(url); await p.waitForFunction(() => window.READY === true && window.renderAt, null, { timeout: 600000 });
  for (const t of ts) { const t0 = Date.now(); await p.evaluate((t) => window.renderAt(t), Number(t)); await p.screenshot({ path: `${pre}_${t}.jpg`, type: 'jpeg', quality: 90 }); console.log('t', t, Date.now() - t0, 'ms'); }
  await b.close();
})();
