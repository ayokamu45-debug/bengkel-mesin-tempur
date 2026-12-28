// MODE HP KENTANG: one switch for weak phones. It gives up looks for speed: fewer pictures a second, smaller pictures, auras that stand
// still, no weather, no shaking, no looping page animations. Rules, timing and rewards stay the same. Mode 'auto' turns it on by itself when
// the phone has little memory or keeps running under ~22 pictures a second; 'on' / 'off' are the player's own choice (menu).
// Kept in its own localStorage key so the save file does not change.
const KEY = 'bmt-hemat';
let cfg = { mode: 'auto', auto: false };
try { cfg = { ...cfg, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* fresh */ }
const small = navigator.deviceMemory <= 2; // GB, only told by Chrome and its relatives
const subs = new Set();
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* private mode */ } };
export const hemat = () => cfg.mode === 'on' || (cfg.mode === 'auto' && (cfg.auto || small));
const dress = () => document.documentElement.classList.toggle('kentang', hemat()); // the page's own effects: kentang rules in landscape.css
const emit = () => { dress(); subs.forEach((f) => f(hemat())); };
dress();
export const hematMode = () => cfg.mode;
export function setHematMode(mode) { cfg = { mode, auto: false }; store(); emit(); }
export function onHemat(f) { subs.add(f); return () => subs.delete(f); }
// true = leave this picture out: at most one every `ms` in MODE HP KENTANG
export const skip = (now, last, ms) => now - last < ms - 5 && hemat();

// Render loops report each frame they draw. A gap over a second is a pause (screen change, tab switch),
// not slowness, so it resets the measurement instead of counting. The weakest phones do have gaps of 300 ms.
// Slow means three windows in a row: opening the game stutters on good phones too.
const SLOW_MS = 45, WINDOW_MS = 5000;
let prev = 0, t0 = 0, sum = 0, n = 0, bad = 0;
export function frameDrawn(now = performance.now()) {
  if (cfg.mode !== 'auto' || hemat()) return;
  const gap = now - prev;
  prev = now;
  if (gap > 1000) { t0 = now; sum = 0; n = 0; return; }
  sum += gap; n++;
  if (now - t0 < WINDOW_MS) return;
  bad = sum / n > SLOW_MS ? bad + 1 : 0;
  if (bad > 2) { cfg.auto = true; store(); emit(); }
  t0 = now; sum = 0; n = 0;
}
