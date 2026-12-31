// The two big blobs that are not needed to build the land. Tools and tests
// that import the sources get them from the modules; the built page gets
// assets.web.js in this file's place (see build.mjs), which downloads them.
export const loadAnimalData = () => import('./animal-assets.js').then((m) => m.ANIMAL_GLB);
export const loadSatelliteData = () => import('./sat2025.js').then((m) => m.SAT_JPEG_B64);
