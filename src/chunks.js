// One InstancedMesh for a whole parish of reeds is always "in view", so every
// clump was drawn every frame, behind the camera and past the horizon too.
// chunkInstanced splits a finished, static InstancedMesh into square chunks
// that are culled one by one. The mesh stays as their parent, so its name and
// its visible switch go on working; it draws nothing itself.
import * as THREE from 'three';

const sets = [];
const _m = new THREE.Matrix4(), _c = new THREE.Color();

// range: metres beyond which one instance is far below a pixel. pad widens the
// bounds for shader wind.
export function chunkInstanced(mesh, { cell = 220, range = 1200, pad = 1 } = {}) {
  const cells = new Map();
  const e = mesh.instanceMatrix.array;
  for (let i = 0; i < mesh.count; i++) {
    const k = Math.floor(e[i * 16 + 12] / cell) + ',' + Math.floor(e[i * 16 + 14] / cell);
    let list = cells.get(k);
    if (!list) cells.set(k, list = []);
    list.push(i);
  }
  const chunks = [];
  for (const list of cells.values()) {
    const c = new THREE.InstancedMesh(mesh.geometry, mesh.material, list.length);
    list.forEach((i, j) => {
      mesh.getMatrixAt(i, _m); c.setMatrixAt(j, _m);
      if (mesh.instanceColor) { mesh.getColorAt(i, _c); c.setColorAt(j, _c); }
    });
    c.name = mesh.name + ':chunk';
    c.castShadow = mesh.castShadow; c.receiveShadow = mesh.receiveShadow;
    c.renderOrder = mesh.renderOrder;
    if (mesh.customDepthMaterial) c.customDepthMaterial = mesh.customDepthMaterial;
    c.computeBoundingSphere();
    c.boundingSphere.radius += pad;
    c.matrixAutoUpdate = false;
    mesh.add(c);
    chunks.push(c);
  }
  mesh.userData.total = mesh.count;
  mesh.count = 0;
  mesh.frustumCulled = false;
  sets.push({ chunks, range });
  return mesh;
}

export function updateChunks(p) {
  for (const { chunks, range } of sets) for (const c of chunks) {
    const s = c.boundingSphere;
    const r = range + s.radius;
    c.visible = s.center.distanceToSquared(p) < r * r;
  }
}
