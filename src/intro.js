// The welcome card. This small script is written into the page itself, so the
// card can be read, and its language switched, while the landscape is still
// downloading. main.js drives it through window.__intro.
import { INTRO } from './content.js';

const $ = (id) => document.getElementById(id);
const TOUCH = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
const FAILED = {
  lv: 'Ainavu neizdevās lejupielādēt. Lūdzu, pārlādē lapu.',
  en: 'The landscape could not be downloaded. Please reload the page.',
};
let lang = 'lv';
try { lang = localStorage.getItem('brezgi-lang') === 'en' ? 'en' : 'lv'; } catch { /* storage may be unavailable for local files */ }

const intro = {
  lang,
  stage: 'loading',                      // a key of INTRO.stages, 'loading', 'failed', or null for ready
  onLang: null,                          // set by main.js once the world can follow
  render() {
    const T = INTRO[intro.lang], tx = $('intro-text');
    document.documentElement.lang = intro.lang;
    if (!tx) return;
    $('intro-kicker').textContent = T.kicker;
    tx.innerHTML = T.paras.map((p) => `<p>${p}</p>`).join('');
    $('intro-how').textContent = TOUCH ? T.howTouch : T.how;
    $('intro-enter').textContent = T.enter + ' →';
    $('intro-lang').textContent = intro.lang === 'lv' ? 'EN' : 'LV';
    $('loader-status').textContent = intro.stage === null ? ''
      : intro.stage === 'failed' ? FAILED[intro.lang] : T.stages[intro.stage] || T.loading;
  },
};
window.__intro = intro;
intro.render();
if (!navigator.webdriver) document.body.classList.add('intro');
$('intro-lang').addEventListener('click', () => {
  intro.lang = intro.lang === 'lv' ? 'en' : 'lv';
  try { localStorage.setItem('brezgi-lang', intro.lang); } catch { /* optional */ }
  intro.render();
  intro.onLang?.(intro.lang);
});
// a script that never arrives must not leave the card waiting for ever
addEventListener('error', (e) => {
  if (e.target?.dataset?.need === undefined) return;
  intro.stage = 'failed';
  intro.render();
}, true);
