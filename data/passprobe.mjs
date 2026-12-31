// Which pass and which objects cost what: node data/passprobe.mjs [artifact] ['2:seta 3:upe'] [rows]
// Counts triangles and draw calls per pass (shadow, mirror, main) and per
// top-level branch, by wrapping renderer.renderBufferDirect.
import puppeteer from 'puppeteer-core';
import { resolve } from 'path';
const art = resolve(process.argv[2] || new URL('../artifact/brezgi-taurene.html', import.meta.url).pathname);
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 180000,
  args: ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu', '--window-size=1600,1000', '--no-sandbox', '--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 1000 });
  await page.goto('file://' + art, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction('window.__shadow && document.querySelector("#loader.done, body:not(:has(#loader))")', { timeout: 90000 });
  for (const [era, view] of (process.argv[3] || '2:seta 2:pagalms 5:pagalms 5:putns 3:upe').split(' ').map((s) => s.split(':')).map(([e, v]) => [+e, v])) {
    await page.evaluate((e, v) => { window.__sim.era(e); window.__sim.jump(v); }, era, view);
    await new Promise((r) => setTimeout(r, 4000));
    const rows = await page.evaluate(async () => {
      const R = window.__renderer, orig = R.renderBufferDirect, acc = new Map();
      const main = window.__sim.camera;
      let shadows = 0, mirrors = 0, frames = 0;
      R.renderBufferDirect = function (cam, scene, geo, mat, obj, group) {
        const pass = cam === main ? 'main' : cam.isOrthographicCamera ? (obj.isMesh && obj.parent ? 'shadow' : 'post') : 'mirror';
        let o = obj; while (o.parent && o.parent !== window.__scene) o = o.parent;
        let n = o.name || o.type; if (o === obj || o.children.length > 5) n += '/' + (obj.name || obj.type).split(':').slice(0, 2).join(':');
        const idx = geo.index ? geo.index.count : geo.attributes.position.count;
        const cnt = Math.min(group ? group.count : Infinity, geo.drawRange.count, idx) / 3 * (obj.isInstancedMesh ? obj.count : 1);
        const k = pass + '|' + n, a = acc.get(k) || [0, 0]; a[0] += cnt; a[1]++; acc.set(k, a);
        return orig.apply(this, arguments);
      };
      await new Promise((r) => { const f = () => (++frames > 12 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
      R.renderBufferDirect = orig;
      return [...acc].map(([k, v]) => [k, v[0] / 12, v[1] / 12]);
    });
    console.log(`\n== era ${era} ${view}  (averages per frame)`);
    for (const p of ['main', 'shadow', 'mirror', 'post']) {
      const r = rows.filter((x) => x[0].startsWith(p + '|')).sort((a, b) => b[1] - a[1]);
      console.log(p.padEnd(8), (r.reduce((s, x) => s + x[1], 0) / 1e6).toFixed(2), 'M tris', r.reduce((s, x) => s + x[2], 0).toFixed(0), 'calls');
      for (const x of r.slice(0, +(process.argv[4] || 7))) console.log('    ', x[0].slice(p.length + 1).padEnd(44), (x[1] / 1e6).toFixed(2), 'M', x[2].toFixed(0), 'calls');
    }
  }
} finally { await browser.close(); }
