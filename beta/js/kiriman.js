// LOGIN HARIAN as a delivery: every day the wreck of BENGKEL 01 drops one pod on our deck, with a gift and a letter of its crew,
// and one of its 28 windows lights up again. Four weeks light the whole ship. The ship itself is a picture (contoh/tes/kiriman-gambar.mjs).
import { forgeAt } from './event_art.js?v=3';
import { R, METAL, DARK, BRASS, hx } from './foe_art.js?v=5';
import { hemat } from './perf.js?v=2';

// who writes, and what. Told in four weeks: an ordinary trip, the voice in the corridor, forgetting, coming home (js/quest.js tells the rest)
export const LETTERS = [
  ['SARI, JURU MASAK', 'Hari pertama di atas. Nasi gosongnya gua kasih ke montir. Dia bilang enak. Bohong.'],
  ['BIMO, MONTIR', 'Baut nomor 12 ilang lagi. Kalau ketemu di kiriman ini, tolong simpenin.'],
  ['TIAR, OPERATOR RADIO', 'Sinyal ke bumi masih bagus. Ibu gua nanya udah makan belum. Tiap malem.'],
  ['OKI, PENJAGA MALAM', 'Dari jendela gua, kota kelihatan kayak papan sirkuit. Gua kangen macetnya.'],
  ['LANI, PERAWAT', 'Nggak ada yang sakit minggu ini. Cuma kangen, dan obatnya nggak ada di kotak gua.'],
  ['GITO, TUKANG LAS', 'Ini gua bikin dari sisa pelat. Nggak tau gunanya apa, tapi bentuknya bagus. Buat lu.'],
  ['NINO, KADET', 'Seminggu! Kapten traktir semua orang es krim. Rasanya oli, tapi tetep es krim.'],
  ['TIAR, OPERATOR RADIO', 'Radio nangkep suara orang ngitung. Satu sampai empat puluh. Itu jumlah kita.'],
  ['BIMO, MONTIR', 'Lorong C nambah satu pintu. Semua pintu di sini gua yang masang. Yang itu bukan.'],
  ['LANI, PERAWAT', 'Tiga orang mimpi hal yang sama. Menara, berdiri tegak, lampunya nyala semua.'],
  ['DARMA, MONTIR', 'Gua denger dia manggil nama gua. Besok gua ikut kapal turun. Maafin gua ya.'],
  ['OKI, PENJAGA MALAM', 'Bintangnya nggak geser dari kemarin. Berarti kita yang berhenti.'],
  ['GITO, TUKANG LAS', 'Nih, buat jaga-jaga. Gua las dua kali, biar nggak ada yang bisa buka dari luar.'],
  ['KAPTEN', 'Dua minggu. Gua bilang ke anak-anak semuanya aman. Itu tugas gua.'],
  ['NINO, KADET', 'Tadi pagi gua lupa nama kapal ini. Padahal ada di dinding, gede banget: 01.'],
  ['SARI, JURU MASAK', 'Gua masak buat empat puluh, yang makan empat puluh satu. Nggak ada yang nanya.'],
  ['TIAR, OPERATOR RADIO', 'Ibu gua nggak nanya udah makan lagi. Suaranya dia, tapi pertanyaannya salah.'],
  ['LANI, PERAWAT', 'Gua tulis nama semua orang di tangan. Kalau luntur, tolong lu yang inget.'],
  ['BIMO, MONTIR', 'Tangan gua dingin, bunyi kalau digerakin. Enak juga, nggak pegel lagi.'],
  ['GITO, TUKANG LAS', 'Gua nggak inget bikin ini buat siapa. Tapi ada nama lu di bawahnya.'],
  ['OKI, PENJAGA MALAM', 'Dari jendela, gua lihat hangar kecil. Lampunya nyala. Itu bengkel lu ya?'],
  ['NINO, KADET', 'Ada mesin lewat depan jendela. Catnya jelek. Tapi gerakannya gua kenal.'],
  ['SARI, JURU MASAK', 'Tiap kiriman lu buka, satu lampu di sini nyala. Jangan berhenti ya.'],
  ['TIAR, OPERATOR RADIO', 'Radio gua nangkep lu ngomong. Jernih banget. Halo, Komandan.'],
  ['BIMO, MONTIR', 'Baut nomor 12 ketemu. Ada di mesin lu. Biarin di situ, gua suka tempatnya.'],
  ['LANI, PERAWAT', 'Namanya udah nggak luntur. Gua hitung lagi: empat puluh, pas.'],
  ['GITO, TUKANG LAS', 'Yang ini terakhir, gua bikin paling bagus. Udah inget buat siapa.'],
  ['KAPTEN', 'Semua lampu nyala. Pintunya gua yang jaga. Bawa mereka pulang, Komandan.'],
];

const W = 640, H = 176, POD = { x: 541, y: 119 }, winAt = (i) => [121 + (i % 7) * 25, 59 + Math.floor(i / 7) * 14];
const IVORY = R('#1d2530', '#3a4654', '#647383', '#93a3b0', '#c3ced4', '#eef2ee'), GOLD = R('#3a1f04', '#74480c', '#b57a18', '#e8ae32', '#ffd968', '#fff7cf'), GLOW = R('#c47a1a', '#ffb62e', '#ffe08a', '#fffbe0'), CYAN = R('#0a3a4c', '#15809a', '#45d6ee', '#d8ffff');
let ship = null;
export const warmKiriman = () => { if (!ship) { ship = new Image(); ship.src = new URL('../assets/login/kapal.png?v=1', import.meta.url).href; } return ship; };

const pods = new Map();
function podPic(gold, open) {
  const id = `${gold}${open}`; if (pods.has(id)) return pods.get(id);
  const F = forgeAt(116, 104, 58, 98, 0.9), A = gold ? GOLD : IVORY, T = gold ? R('#13062b', '#2b1159', '#4a2190', '#6d3bc4', '#9a6cec', '#d9c2ff') : R('#2a0d08', '#5c1f10', '#a03a1a', '#dd6428', '#ff9a4a', '#ffd9a8');
  for (const s of [-1, 1]) { F.limb(s * 34, -14, s * 44, -2, 6, 5, METAL, 0.5); F.poly([[s * 36, -3], [s * 52, -3], [s * 54, 2], [s * 34, 2]], DARK, { b: 2, v: 0.5 }); }
  if (open) { // two doors swung out, light inside
    F.poly([[-30, -74], [30, -74], [34, -60], [34, -10], [28, -3], [-28, -3], [-34, -10], [-34, -60]], A, { b: 5, v: 0.4 });
    F.poly([[-25, -66], [25, -66], [27, -58], [27, -12], [-27, -12], [-27, -58]], GLOW, { b: 9, v: 0.78 });
    for (const s of [-1, 1]) { F.poly([[s * 28, -67], [s * 47, -74], [s * 50, -8], [s * 29, -10]], A, { b: 4, v: 0.56 }); F.poly([[s * 31, -44], [s * 48, -47], [s * 49, -36], [s * 31, -35]], T, { b: 2, v: 0.55 }); F.poly([[s * 33, -60], [s * 44, -64], [s * 45, -53], [s * 33, -51]], DARK, { b: 1.5, v: 0.42 }); }
  } else {
    F.poly([[-30, -74], [30, -74], [36, -60], [36, -10], [30, -3], [-30, -3], [-36, -10], [-36, -60]], A, { b: 7, v: 0.54 });
    F.poly([[-36, -46], [36, -46], [36, -32], [-36, -32]], T, { b: 3, v: 0.55 });
    F.poly([[-1.2, -73], [1.2, -73], [1.2, -4], [-1.2, -4]], DARK, { b: 0.6, v: 0.24 });
    for (const s of [-1, 1]) { F.poly([[s * 7, -67], [s * 25, -67], [s * 27, -58], [s * 27, -51], [s * 7, -51]], DARK, { b: 1.5, v: 0.34 }); F.poly([[s * 9, -65], [s * 23, -65], [s * 25, -58], [s * 9, -58]], CYAN, { b: 1.5, v: 0.4 }); for (const y of [-26, -20, -14]) F.poly([[s * 10, y], [s * 28, y], [s * 28, y + 2.4], [s * 10, y + 2.4]], DARK, { b: 0.8, v: 0.36 }); for (const y of [-41, -37]) F.px(s * 30 - 1, y, 2, 2, hx('#0b0f16')); }
    F.ball(0, -39, 7.5, BRASS, 0.56); F.ball(0, -39, 5, DARK, 0.4); F.poly([[-3.4, -40], [3.4, -40], [3.4, -38], [-3.4, -38]], BRASS, { b: 0.6, v: 0.8 });
  }
  // roof: hook ring and a lamp
  F.poly([[-26, -80], [26, -80], [31, -73], [-31, -73]], METAL, { b: 2.5, v: 0.56 }); F.limb(-8, -80, -5, -88, 3, 3, METAL, 0.6); F.limb(8, -80, 5, -88, 3, 3, METAL, 0.6); F.limb(-5, -89, 5, -89, 3.6, 3.6, METAL, 0.66); F.ball(22, -83, 3.4, DARK, 0.5);
  const c = F.canvas(); pods.set(id, c); return c;
}
// the people behind the windows, 16 x 8: h head, b body
const CREW = [
  ['......hh........', '......hh........', '.....bbbb.......', '....bbbbbb......', '....bbbbbb......', '....bbbbbb......'],
  ['..........hh.b..', '..........hh.b..', '.........bbbbb..', '........bbbbb...', '........bbbbb...', '........bbbbb...'],
  ['....wwww........', '....wwww........', '.....hh.........', '....bbbb........', '...bbbbbb.bb....', '...bbbbbbbbb....'],
  ['................', '................', '........b...b...', '........bbbbb...', '..b.....bbbbb...', '...bbbbbbbbbb...'],
  ['...hh.....hh....', '...hh.....hh....', '..bbbb...bbbb...', '.bbbbbb.bbbbbb..', '.bbbbbb.bbbbbb..', '.bbbbbb.bbbbbb..'],
  ['................', '.......hhh......', '.......hhh......', '......bbbbb.....', 'bbbbbbbbbbbbbb..', '................'],
];
let lamps = null;
function lampPics() { // [people][arm down / up], and the glow around a lit window
  const make = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
  const one = (k, up) => make(16, 8, (g) => {
    ['#fff0b8', '#ffe08a', '#ffd06a', '#ffc152', '#ffb23f', '#f79f30', '#e88b25', '#c96f1b'].forEach((c, y) => { g.fillStyle = c; g.fillRect(0, y, 16, 1); });
    CREW[k].forEach((row, y) => [...row].forEach((q, x) => { if (q === '.') return; g.fillStyle = q === 'w' ? '#8a5a2a' : '#3a1a08'; g.fillRect(x + (up && k !== 1 ? 1 : 0), y + 2 - (up && k === 1 && x > 12 ? 1 : 0), 1, 1); }));
  });
  const halo = make(48, 40, (g) => { const q = g.createRadialGradient(24, 20, 2, 24, 20, 20); q.addColorStop(0, 'rgba(255,190,90,0.42)'); q.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = q; g.fillRect(0, 0, 48, 40); });
  return (lamps = { crew: CREW.map((_, k) => [one(k, 0), one(k, 1)]), halo });
}

// cv: the canvas. o: { lit: windows on, gold: the pod of a seventh day, open: already opened today, thud(), light() for the sounds }
// open(): plays the opening; the promise ends when the new window is lit
export function kiriman(cv, o) {
  const g = cv.getContext('2d'), pic = warmKiriman(), L = lamps || lampPics(), t0 = performance.now(), low = hemat(), bits = [];
  let lit = o.lit, opened = o.open ? -9 : 0, done = null, last = 0, landed = o.open, pv = t0; cv.width = W; cv.height = H;
  const add = (x, y, n, c, v, up = 0) => { for (let i = 0; i < (low ? Math.ceil(n / 3) : n); i++) { const a = Math.random() * 6.28, s = v * (0.4 + Math.random()); bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7 - up, t: 0, d: 0.5 + Math.random() * 0.6, c: c[i % c.length] }); } };
  function frame(now) {
    if (!cv.isConnected || cv.closest('[hidden]')) return;
    requestAnimationFrame(frame); if (now - last < (opened > 0 || !landed ? 30 : low ? 140 : 65) - 5 || !pic.naturalWidth) return; last = now;
    const t = (now - t0) / 1000, dt = Math.min(0.1, (now - pv) / 1000), op = opened > 0 ? (now - opened) / 1000 : opened < 0 ? 9 : -1; pv = now;
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(pic, 0, 0);
    // the crew at their windows
    g.globalCompositeOperation = 'lighter'; for (let i = 0; i < lit; i++) { const [x, y] = winAt(i); g.drawImage(L.halo, x - 16, y - 16); }
    g.globalCompositeOperation = 'source-over'; for (let i = 0; i < lit; i++) { const [x, y] = winAt(i); g.drawImage(L.crew[(i * 5 + Math.floor(i / 7)) % CREW.length][Math.floor(t * 1.2 + i * 1.7) % 4 === 0 ? 1 : 0], x, y); }
    g.globalCompositeOperation = 'lighter';
    if (lit >= 28) for (const [y, r] of [[66, 7], [86, 8], [105, 6]]) for (let k = 0; k < 5; k++) { const s = r * (1 - k * 0.15), x = 22 - k * 5 - Math.random() * 2; g.fillStyle = ['#ffffff', '#b8f4ff', '#5fd8ff', '#2a8cff', '#1a4ac0'][k]; g.globalAlpha = 0.75 - k * 0.12; g.fillRect(x - 4, y - s / 2, 8, s); } // every light on: the engines run again
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // the pod: falls in, waits and knocks, opens
    const fall = landed ? 1 : Math.min(1, t / 0.75), py = POD.y - Math.round((1 - fall * fall) * 150), knock = opened === 0 && landed && t % 2.6 < 0.36 ? Math.round(Math.sin(t * 70)) : op >= 0 && op < 0.45 ? Math.round(Math.sin(op * 95) * (1 + op * 4)) : 0, isOpen = op >= 0.45;
    if (!landed) { g.globalAlpha = 0.5; g.fillStyle = '#8fdcff'; for (let i = 0; i < 6; i++) g.fillRect(POD.x - 26 + i * 10, py - 118 - ((i * 13) % 20), 1, 34); g.globalAlpha = 1; if (fall === 1) { landed = true; o.thud?.(); add(POD.x, POD.y, 26, ['#8b9aac', '#5c6b7d', '#c3ced4'], 90, 10); } }
    if (isOpen) { // rays out of the doors
      const k = Math.min(1, (op - 0.45) * 4), pulse = 0.8 + Math.sin(t * 2.4) * 0.12; g.save(); g.translate(POD.x, POD.y - 34); g.globalCompositeOperation = 'lighter'; const beam = g.createRadialGradient(0, 0, 6, 0, 0, 92); beam.addColorStop(0, o.gold ? '#d9b0ff' : '#ffd968'); beam.addColorStop(1, '#00000000'); g.fillStyle = beam;
      for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.08 + i * 0.105) + Math.sin(t * 0.5 + i) * 0.05, l = (i % 2 ? 62 : 92) * k; g.globalAlpha = 0.5 * pulse; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - 0.09) * l, Math.sin(a - 0.09) * l); g.lineTo(Math.cos(a + 0.09) * l, Math.sin(a + 0.09) * l); g.fill(); }
      g.restore();
    }
    const c = podPic(!!o.gold, isOpen); g.drawImage(c, POD.x - (c.width >> 1) + knock, py - c.height + 5);
    if (Math.floor(t * 1.6) % 2) { g.fillStyle = isOpen ? '#5bff9b' : '#ff4d5e'; g.fillRect(POD.x + 18 + knock, py - 78, 4, 3); }
    // the light that flies to its window
    if (op >= 0.75 && op < 1.55 && opened > 0) { const q = (op - 0.75) / 0.8, e = q * q * (3 - 2 * q), [wx, wy] = winAt(lit), x = POD.x + (wx + 8 - POD.x) * e, y = POD.y - 40 + (wy + 4 - POD.y + 40) * e - Math.sin(e * Math.PI) * 46; g.globalCompositeOperation = 'lighter'; g.drawImage(L.halo, x - 24, y - 20); g.drawImage(L.halo, x - 24, y - 20); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fffbe0'; g.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4); if (!low) bits.push({ x, y, vx: 0, vy: 8, t: 0, d: 0.4, c: '#ffd968' }); }
    if (op >= 0.45 && op < 0.6 && opened > 0 && !frame.a) { frame.a = 1; add(POD.x, POD.y - 40, 34, o.gold ? ['#d9c2ff', '#ffd968', '#ffffff'] : ['#ffd968', '#ffffff', '#ffb62e'], 150, 60); }
    if (op >= 1.55 && opened > 0 && done) { const [wx, wy] = winAt(lit); lit++; add(wx + 8, wy + 4, 22, ['#ffd968', '#fff0b8', '#ff9a4a'], 80); o.light?.(); done(); done = null; }
    for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; if ((b.t += dt) > b.d) { bits.splice(i, 1); continue; } b.vy += 130 * dt; b.x += b.vx * dt; b.y += b.vy * dt; g.globalAlpha = 1 - b.t / b.d; g.fillStyle = b.c; g.fillRect(Math.round(b.x), Math.round(b.y), 2, 2); }
    g.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
  return { open: () => new Promise((res) => { if (opened) return res(); landed = true; opened = performance.now(); done = res; setTimeout(res, 4000); }) };
}
