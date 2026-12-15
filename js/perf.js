// v2.12 MODE HEMAT: one switch for weak phones. Mode 'auto' turns it on by itself when the 3D
// keeps running under ~20 fps; 'on' / 'off' are the player's own choice (menu). Kept in its own
// localStorage key so the save file does not change.
const KEY = 'bmt-hemat';
let cfg = { mode: 'auto', auto: false };
try { cfg = { ...cfg, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* fresh */ }
const subs = new Set();
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { /* private mode */ } };
const emit = () => subs.forEach((f) => f(hemat()));

export const hemat = () => cfg.mode === 'on' || (cfg.mode === 'auto' && cfg.auto);
export const hematMode = () => cfg.mode;
export function setHematMode(mode) { cfg = { mode, auto: false }; store(); emit(); }
export function onHemat(f) { subs.add(f); return () => subs.delete(f); }

// Render loops report each frame they draw. A frame gap over 250 ms is a pause (screen change,
// tab switch, shader compile), not slowness, so it resets the measurement instead of counting.
const SLOW_MS = 50, WINDOW_MS = 5000;
let prev = 0, t0 = 0, sum = 0, n = 0;
export function frameDrawn(now) {
  if (cfg.mode !== 'auto' || cfg.auto) return;
  const gap = now - prev;
  prev = now;
  if (gap > 250) { t0 = now; sum = 0; n = 0; return; }
  sum += gap; n++;
  if (now - t0 < WINDOW_MS) return;
  if (sum / n > SLOW_MS) { cfg.auto = true; store(); emit(); }
  t0 = now; sum = 0; n = 0;
}
