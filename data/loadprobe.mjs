// Loading and smoothness as a visitor meets them: node data/loadprobe.mjs [artifact] [mbps=0] [cpuSlowdown=1] [outDir]
// Serves the page gzipped over http, keeps the welcome card on, and reports
// when the card can be read, when "Step in" appears, long tasks, frame-time
// percentiles while flying, and what an era switch costs.
import puppeteer from 'puppeteer-core';
import http from 'http';
import { resolve, dirname, join, extname } from 'path';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { gzipSync } from 'zlib';
const art = resolve(process.argv[2] || new URL('../artifact/brezgi-taurene.html', import.meta.url).pathname);
const mbps = +(process.argv[3] || 0), cpu = +(process.argv[4] || 1), out = process.argv[5];
if (out) mkdirSync(out, { recursive: true });
const cache = new Map();
const srv = http.createServer((q, s) => {
  const f = join(dirname(art), decodeURIComponent(new URL(q.url, 'http://x').pathname));
  if (!f.startsWith(dirname(art)) || !existsSync(f)) { s.writeHead(404); return s.end(); }
  if (!cache.has(f)) cache.set(f, gzipSync(readFileSync(f)));
  const b = cache.get(f);
  s.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[extname(f)] || 'application/octet-stream', 'content-encoding': 'gzip', 'content-length': b.length });
  s.end(b);
}).listen(0, '127.0.0.1');
await new Promise((r) => srv.once('listening', r));
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 300000,
  args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu', '--window-size=1600,1000', '--no-sandbox', '--disable-dev-shm-usage', '--disable-blink-features=AutomationControlled'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 1000 });
  page.on('pageerror', (e) => console.log('[pageerror]', e.message.slice(0, 300)));
  page.on('console', (m) => { if (/^\[(boot|frame)/.test(m.text()) || m.type() === 'error') console.log(m.text().slice(0, 200)); });
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    window.__long = [];
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true });
    const poll = () => {
      const t = document.querySelector('#intro-text');
      if (!window.__read && t && t.textContent.length > 100) window.__read = performance.now();
      const b = document.querySelector('#intro-enter');
      if (!window.__ready && b && !b.hidden && window.__sim) window.__ready = performance.now(); else requestAnimationFrame(poll);
    };
    requestAnimationFrame(poll);
  });
  const c = await page.createCDPSession();
  if (mbps) { await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: mbps * 125000, uploadThroughput: mbps * 125000 }); }
  if (cpu > 1) await c.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const url = `http://127.0.0.1:${srv.address().port}/${art.split('/').pop()}`;
  page.goto(url, { waitUntil: 'domcontentloaded', timeout: 240000 }).catch((e) => console.log('[goto]', e.message));
  if (out) for (const s of [1, 2, 3]) { await new Promise((r) => setTimeout(r, 1000)); await page.screenshot({ path: `${out}/load${s}.png` }).catch(() => {}); }
  await page.waitForFunction('window.__ready', { timeout: 240000, polling: 200 });
  const r = await page.evaluate(() => ({ fcp: performance.getEntriesByName('first-contentful-paint')[0]?.startTime, read: window.__read, ready: window.__ready, long: window.__long }));
  console.log(`first paint ${(r.fcp / 1000).toFixed(2)}s  readable ${(r.read / 1000).toFixed(2)}s  step-in ${(r.ready / 1000).toFixed(2)}s`);
  console.log('worst blocks while loading (at ms, long ms):', JSON.stringify(r.long.filter((l) => l[0] < r.ready).sort((a, b) => b[1] - a[1]).slice(0, 8)));
  if (out) await page.screenshot({ path: `${out}/ready.png` });
  await page.evaluate(() => { window.__long.length = 0; document.querySelector('#intro-enter').click(); });
  const measure = (label, sec, fn) => page.evaluate(async (label, sec, src) => {
    const step = new Function('u', src), d = [], long0 = window.__long.length; let last = performance.now(); const t0 = last;
    await new Promise((res) => { const f = () => { const n = performance.now(); d.push(n - last); last = n; const u = (n - t0) / (sec * 1000); if (u >= 1) return res(); step(u); requestAnimationFrame(f); }; requestAnimationFrame(f); });
    const s = d.slice(1).sort((a, b) => a - b), q = (p) => s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(0);
    return `${label.padEnd(26)} median ${q(0.5)}ms  p95 ${q(0.95)}ms  p99 ${q(0.99)}ms  max ${q(1)}ms  >50ms: ${s.filter((x) => x > 50).length}  gov ${window.__gov.level}  tris ${(window.__renderer.info.render.triangles / 1e6).toFixed(1)}M calls ${window.__renderer.info.render.calls}`;
  }, label, sec, fn);
  console.log(await measure('first 8 s in the world', 8, ''));
  await page.waitForFunction('window.__prepDone', { timeout: 120000, polling: 500 }).catch(() => console.log('prep never finished'));
  const fly = 'const a=u*900; const x=-200+a*0.3, z=-300+a; const y=window.__sim.groundAt(x,z)+H; window.__sim.setCam(x,y,z,x+20,y-H*0.15,z+60);';
  for (const era of [2, 5]) {
    await page.evaluate((e) => window.__sim.era(e), era);
    await new Promise((r) => setTimeout(r, 2500));
    console.log(await measure(`era ${era} low flight 100 m/s`, 9, fly.replaceAll('H', '9')));
    console.log(await measure(`era ${era} high flight`, 9, fly.replaceAll('H', '260')));
  }
  for (const era of [0, 1, 3, 4]) {
    const ms = await page.evaluate(async (e) => { window.__long.length = 0; const t = performance.now(); window.__sim.switchEra(e); await new Promise((r) => setTimeout(r, 2600)); return window.__long.slice(); }, era);
    console.log(`switch to era ${era}: blocks`, JSON.stringify(ms.map((l) => l[1])));
  }
} finally { await browser.close(); srv.close(); }
