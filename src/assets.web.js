// Stands in for assets.js in the built page: each blob is its own script in
// artifact/data/, fetched by a script tag so that the page also works from
// a file:// address, where fetch() is not allowed.
const pending = new Map();
function load(name) {
  if (!pending.has(name)) pending.set(name, new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = globalThis.__brezgiFiles[name];
    s.onload = () => {
      const v = globalThis.__brezgiData?.[name];
      s.remove();
      if (v === undefined) return reject(new Error(`${name} did not load`));
      delete globalThis.__brezgiData[name];
      resolve(v);
    };
    s.onerror = () => { pending.delete(name); s.remove(); reject(new Error(`${name} did not load`)); };
    document.head.appendChild(s);
  }));
  return pending.get(name);
}
export const loadAnimalData = () => load('animals');
export const loadSatelliteData = () => load('sat2025');
