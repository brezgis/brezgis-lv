// Z-fighting finder: node data/zfight.mjs [outDir]. Holds the world still and
// renders each view twice in one task, once with the page's own near plane and
// once with another, then counts pixels that change. Depth is the only thing
// that differs, so changed pixels are surfaces the depth buffer cannot order.
import puppeteer from 'puppeteer-core';
import { mkdirSync, writeFileSync } from 'fs';
const out = process.argv[2]; if (out) mkdirSync(out, { recursive: true });
const br = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 90000, args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu', '--no-sandbox', '--disable-dev-shm-usage'] });
try {
  const p = await br.newPage(); await p.setViewport({ width: 1200, height: 750 });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto(new URL('../artifact/brezgi-taurene.html', import.meta.url).href);
  await p.waitForFunction('window.__shadow && document.querySelector("#loader.done, body:not(:has(#loader))")', { timeout: 60000 });
  await p.evaluate(() => { const s = window.__sim.sky.state; s.paused = true; s.t = 0.42; });
  for (const era of [2, 3, 4, 5]) {
    await p.evaluate((e) => window.__sim.era(e), era); await new Promise((r) => setTimeout(r, 1500));
    for (const [name, x, z, h, yaw] of [['ground', 60, 90, 2, 0.8], ['roof', 60, 90, 25, 0.8], ['60m', 300, 500, 60, 0.4], ['120m', 300, 700, 120, 0.2], ['250m', 200, 900, 250, 0.1], ['500m', 100, 1200, 500, 0]]) {
      const r = await p.evaluate(async (x, z, h, yaw) => {
        const y = window.__sim.groundAt(x, z) + h;
        window.__sim.setCam(x, y, z, x - Math.sin(yaw) * 300, y - h * 0.7 - 1, z - Math.cos(yaw) * 300);
        await new Promise((r) => setTimeout(r, 900));
        const R = window.__renderer, S = window.__scene, cam = window.__sim.camera.clone(), own = cam.near;
        const c = R.domElement, shot = (near) => {
          cam.near = near; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
          R.setRenderTarget(null); R.clear(); R.render(S, cam);
          const k = document.createElement('canvas'); k.width = c.width; k.height = c.height; const g = k.getContext('2d'); g.drawImage(c, 0, 0);
          return [g.getImageData(0, 0, k.width, k.height), k];
        };
        const count = (a, b, k) => { let n = 0; const g = k && k.getContext('2d'), o = g && g.createImageData(a.width, a.height); for (let i = 0; i < a.data.length; i += 4) { const d = Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2]); if (d > 36) n++; if (o) { o.data[i] = d > 36 ? 255 : a.data[i] / 3; o.data[i + 1] = a.data[i + 1] / 3; o.data[i + 2] = a.data[i + 2] / 3; o.data[i + 3] = 255; } } if (g) g.putImageData(o, 0, 0); return n; };
        const ref = Math.max(own, Math.min(h * 0.5, 60)) || own;
        const [best] = shot(h < 20 ? 1 : ref), [again] = shot(h < 20 ? 1 : ref), [oldOne, k] = shot(0.5), [now] = shot(own);
        const res = { noise: count(best, again), before: count(best, oldOne, k), now: count(best, now), own, img: k.toDataURL('image/jpeg', 0.8) };
        return res;
      }, x, z, h, yaw);
      console.log(`era ${era} ${name.padEnd(7)} near ${r.own.toFixed(1).padStart(5)}  unstable pixels: noise ${r.noise}, near 0.5 ${r.before}, now ${r.now}`);
      if (out && r.before > 150) writeFileSync(`${out}/${era}-${name}.jpg`, Buffer.from(r.img.split(',')[1], 'base64'));
    }
  }
} finally { await br.close(); }
