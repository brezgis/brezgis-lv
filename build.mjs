// Build the page: the welcome card and its script are written into the HTML,
// and the sim and its big data files go beside it, so they download in
// parallel and the card can be read at once.
import { build } from 'esbuild';
import { createHash } from 'crypto';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';

mkdirSync('artifact/data', { recursive: true });
const files = {};
// ?v= changes with the content, so a cached file is never paired with a page
// from another build
function emit(name, text) {
  writeFileSync(`artifact/data/${name}.js`, text);
  files[name] = `data/${name}.js?v=${createHash('sha256').update(text).digest('hex').slice(0, 10)}`;
}
const setData = (name, value) => `(globalThis.__brezgiData??={}).${name}=${JSON.stringify(value)};\n`;

const { ANIMAL_GLB } = await import('./src/animal-assets.js');
const { SAT_JPEG_B64 } = await import('./src/sat2025.js');
emit('animals', setData('animals', ANIMAL_GLB));
emit('sat2025', setData('sat2025', SAT_JPEG_B64));

const split = {
  name: 'split-data',
  setup(b) {
    b.onLoad({ filter: /[\\/]src[\\/]assets\.js$/ }, () => ({ contents: readFileSync('src/assets.web.js', 'utf8'), loader: 'js' }));
    b.onLoad({ filter: /[\\/]src[\\/]heightmap\.js$/ }, ({ path }) => {
      const src = readFileSync(path, 'utf8'), data = {};
      const contents = src
        .replace(/^const HM_Z = (".*");$/m, (m, v) => { data.z = JSON.parse(v); return 'const HM_Z = globalThis.__brezgiData.height.z;'; })
        .replace(/^const HM_PATCH_DATA = (\[.*\]);$/m, (m, v) => { data.patches = JSON.parse(v); return 'const HM_PATCH_DATA = globalThis.__brezgiData.height.patches;'; });
      if (!data.z || !data.patches) throw new Error('heightmap.js no longer has the layout build.mjs expects');
      emit('height', setData('height', data));
      return { contents, loader: 'js' };
    });
  },
};
// READABLE=1 keeps function names, for profiling
const common = { bundle: true, minify: !process.env.READABLE, format: 'iife', target: 'es2022', logLevel: 'info', plugins: [split] };
await build({ ...common, entryPoints: ['src/main.js'], outfile: 'dist/bundle.js' });
await build({ ...common, entryPoints: ['src/intro.js'], outfile: 'dist/intro.js' });
emit('app', readFileSync('dist/bundle.js', 'utf8'));

let page = readFileSync('artifact/page.html', 'utf8');
// chronicle: WRITEUP.html fragment if present
let about = '<p>Chronicle forthcoming.</p>';
if (existsSync('artifact/about-fragment.html')) {
  about = readFileSync('artifact/about-fragment.html', 'utf8');
}
// the Chronicle's source list is the one the era panels cite (src/content.js)
const { SOURCES } = await import('./src/content.js');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
about = about.replace('<!--SOURCES-->', () => SOURCES.map((s) =>
  `<li>${esc(s.t)}. <a href="${s.u}">${esc(s.u.replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</a></li>`).join('\n'));
const put = (mark, text) => {
  if (!page.includes(mark)) throw new Error(`artifact/page.html has no ${mark}`);
  page = page.replace(mark, () => text);
};
put('<!--ABOUT-->', about);
put('/*INTRO*/', readFileSync('dist/intro.js', 'utf8').replace(/<\/script>/g, '<\\/script>'));
put('<!--PRELOAD-->', `<link rel="preload" as="script" href="${files.height}">
<link rel="preload" as="script" href="${files.app}">
<link rel="preload" as="script" href="${files.animals}">`);
put('<!--SCRIPTS-->', `<script>window.__brezgiFiles = ${JSON.stringify({ animals: files.animals, sat2025: files.sat2025 })};</script>
<script defer data-need src="${files.height}"></script>
<script defer data-need src="${files.app}"></script>`);
writeFileSync('artifact/brezgi-taurene.html', page);
console.log('artifact/brezgi-taurene.html', (page.length / 1024).toFixed(0) + ' KB');
