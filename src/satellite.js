// The 2025 ground photograph, one decoded image shared by the terrain and the
// map. It is a 2 MB download that only 2025 needs, so it is fetched after the
// opening era is standing, or at once if someone goes to 2025 sooner.
import { loadSatelliteData } from './assets.js';

let job = null;
export function satelliteImage() {
  if (!job) {
    job = loadSatelliteData().then((b64) => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('satellite image did not decode'));
      img.src = 'data:image/jpeg;base64,' + b64;
    })).catch((e) => { job = null; throw e; });   // a failed download may be tried again
  }
  return job;
}
