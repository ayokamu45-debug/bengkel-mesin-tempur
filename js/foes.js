// Enemy machine looks: each enemy type is built from the same part kit as the player's machines,
// in a hostile paint scheme (portrait.js renders them).
import { WHEELS } from './data.js?v=10';

const findItem = (slot, pred) => WHEELS.find((w) => w.key === slot).items.find(pred);

const FOE_LOOK = {
  trooper: { kelas: 'MECHA', legs: ['biped', 'digi', 'biped'], body: ['block', 'wedge', 'dome'], kanan: ['gatling', 'shotgun', 'pulse', 'cannon'], kiri: ['shield', 'axe', 'grenade', null] },
  tank: { kelas: 'LANDSHIP', legs: ['crawl2', 'crawl4', 'half'], body: ['casemate', 'wedgeh', 'fortress'], turret: ['cannon', 'rail', 'mg'] },
  arty: { kelas: 'LANDSHIP', legs: ['siege', 'crawl2'], body: ['casemate', 'fortress'], turret: ['mortar', 'missile'] },
  cmdr: { kelas: 'MECHA', legs: ['quad', 'spider'], body: ['tall', 'dome'], kanan: ['rail', 'beam', 'plasma'], turret: ['dish'] },
  boss: { kelas: 'MECHA', legs: ['spider', 'quad'], body: ['block', 'dome'], kanan: ['gatling', 'plasma'], kiri: ['hammer', 'axe'], turret: ['missile', 'rail'], modul: ['pack'] },
  mini: { kelas: 'MECHA', legs: ['digi', 'biped'], body: ['wedge', 'block'], kanan: ['cannon', 'rail'], kiri: ['axe', 'chainsaw'], turret: ['rail', 'missile'] },
  jet: { kelas: 'AIRCRAFT', legs: ['jet', 'vtol'], body: ['fighter', 'bomber'], kanan: ['gatling', 'rocket'] },
  heli: { kelas: 'AIRCRAFT', legs: ['rotor', 'vtol'], body: ['gunship'], kanan: ['gatling', 'rocket'], turret: ['missile', 'mg'] },
  gunboat: { kelas: 'WARSHIP', legs: ['wjet', 'foil'], body: ['destroyer', 'cata'], turret: ['cannon', 'mg'] },
  frigate: { kelas: 'WARSHIP', legs: ['screw'], body: ['dread', 'destroyer'], turret: ['missile', 'cannon'], modul: ['pack', 'antenna'] },
  sniper: { kelas: 'MECHA', legs: ['digi', 'biped'], body: ['tall', 'wedge'], kanan: ['sniper', 'rail'], modul: ['antenna'] },
  brute: { kelas: 'MECHA', legs: ['biped', 'quad'], body: ['block', 'barrel'], kanan: ['hammer', 'drill', 'chainsaw'], kiri: ['shield', 'claw'] },
  hover: { kelas: 'HOVERCRAFT', legs: ['skirt', 'fans', 'disc'], body: ['pod', 'saucer'], kanan: ['pulse', 'gatling'], turret: ['mg', 'cannon'] },
};
// where each enemy's gun barrel ends (foe_art.js): x in world units, z in height
export const FOE_MZ = { trooper: [66, -33], sniper: [116, -43], cmdr: [88, -43], boss: [150, -67], tank: [104, -47], arty: [84, -88], gen: [0, -78], hover: [92, -20], gunboat: [84, -41], frigate: [112, -48], jet: [66, -46], heli: [62, -37], drone: [30, -41] };
const FOE_PAINT = ['#7a2b2b', '#5d3b2a', '#4a2a3a', '#6a4a22', '#3a2a2e', '#7a3a1a', '#5a1e2a', '#4e4a3a'];
const FOE_TIER = ['BIASA', 'LANGKA', 'EPIK'];
const pickR = (a) => a[Math.floor(Math.random() * a.length)];
export function foeBy(k, ch = 1) {
  const L = FOE_LOOK[k];
  if (!L) return null;
  const tier = k === 'boss' ? 'MITOS' : k === 'mini' ? 'LEGENDA' : FOE_TIER[Math.min(FOE_TIER.length - 1, Math.floor(Math.random() * (ch + 0.6)))];
  const pick = (slot, kind, cls) => { if (!kind) return undefined; const it = findItem(slot, (x) => x.kind === kind && (!cls || x.cls === cls)); return it ? { ...it, tier } : undefined; };
  const opt = (v) => (Array.isArray(v) ? pickR(v) : v);
  const kiri = opt(L.kiri);
  return {
    kelas: { key: L.kelas }, cat: { color: pickR(FOE_PAINT) },
    rangka: pick('rangka', opt(L.legs), L.kelas), lambung: pick('lambung', opt(L.body), L.kelas),
    kanan: pick('kanan', opt(L.kanan)), kiri: kiri && (pick('kiri', kiri) || pick('kanan', kiri)),
    turret: pick('turret', opt(L.turret)), modul: pick('modul', opt(L.modul)),
  };
}
