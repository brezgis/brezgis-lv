// Fixed views in one boot, for before/after comparison and for z-fighting:
// node data/walkshots.mjs <artifact> <outDir>. Each aerial view is taken twice
// with the camera moved 0.4 m, so surfaces that fight show up as a difference.
import puppeteer from 'puppeteer-core';
import { resolve } from 'path';
import { mkdirSync } from 'fs';
const art = resolve(process.argv[2]), out = process.argv[3]; mkdirSync(out, { recursive: true });
const br = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--allow-file-access-from-files'] });
try {
  const p = await br.newPage(); await p.setViewport({ width: 1400, height: 875 });
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 200)); });
  await p.goto('file://' + art); await p.waitForFunction('window.__shadow && document.querySelector("#loader.done, body:not(:has(#loader))")', { timeout: 60000 });
  await p.evaluate(() => { const s = window.__sim.sky.state; s.paused = true; s.t = 0.42; document.head.insertAdjacentHTML('beforeend', '<style>body>*:not(#scene){display:none!important}</style>'); });
  for (const [era, view] of [[2, 'pagalms'], [1, 'upe'], [3, 'muiza'], [4, 'ezers'], [0, 'seta'], [5, 'putns'], [4, 'putns']]) {
    await p.evaluate((e, v) => { window.__sim.era(e); window.__sim.jump(v); }, era, view);
    await new Promise((r) => setTimeout(r, 2200));
    await p.screenshot({ path: `${out}/${era}-${view}.png` });
    if (view === 'putns') {
      await p.evaluate(() => { window.__sim.camera.position.y += 0.4; window.__rig.adoptCamera(); });
      await new Promise((r) => setTimeout(r, 400)); await p.screenshot({ path: `${out}/${era}-${view}-b.png` });
    }
  }
  console.log('frame errors', await p.evaluate(() => window.__frameErrors.length), 'near', await p.evaluate(() => window.__sim.camera.near.toFixed(2)));
} finally { await br.close(); }
