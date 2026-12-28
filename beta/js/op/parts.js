// OPERASI: what every gacha part does. RIGHT ARM = basic attack + its own skill, LEFT ARM, TURRET and MODULE = one skill each.
// K is the toolbox from sim.js: K.P machine, K.foes() enemies, K.cone / K.line / K.round pick targets, K.hurt, K.blast, K.fire (bullet),
// K.lob (arcing shell), K.zone (burning floor), K.later(every, n, fn), K.rush (charge), K.say (effect), K.aim() angle, K.spot() point aimed at.
const TAU = Math.PI * 2, { cos, sin, random } = Math, rr = (a, b) => a + random() * (b - a);
const swing = (K, o) => { const got = K.cone(o.reach, o.wide); for (const f of got) K.hurt(f, o.dmg, { knock: o.knock || 0, tone: o.tone, stun: random() < (o.stunP || 0) ? 0.7 : 0, crit: o.crit, bleed: o.bleed, burn: o.burn }); K.props(o.reach, o.wide); if (o.parry) K.parry(o.reach + 8); K.say('slash', { a: K.aim(), g: o.g, tone: o.tone, got: got.length > 0, reach: o.reach, wide: o.wide }); return got; };
const thrust = (K, o) => { const got = K.line(o.reach, o.pad); for (const f of got) K.hurt(f, o.dmg, { knock: o.knock || 0, tone: o.tone, stun: random() < (o.stunP || 0) ? 0.7 : 0, crit: o.crit }); K.props(o.reach, 0.5); K.say('thrust', { a: K.aim(), g: o.g, tone: o.tone, reach: o.reach, got: got.length > 0 }); return got; };

// name = attack, info = what makes it different, rate = seconds between attacks, reach = how close auto aim must be
export const ARM = {
  blade: { name: 'PEDANG', tone: 'eng', melee: 96, rate: 0.32, info: 'Tebasan ketiga ngelempar gelombang. Bisa mantulin peluru.', cd: 5,
    hit(K, n) { swing(K, { g: 'blade', reach: 96, wide: 1.2, dmg: 19, knock: 70, tone: 'eng', parry: 1, crit: 0.12 }); if (n % 3 === 2) K.fire({ v: 520, life: 0.6, dmg: 22, tone: 'eng', look: 'wave', r: 20, pierce: 1 }); },
    skill: 'TEBASAN KILAT', desc: 'Melesat nembus barisan musuh sambil nebas', use(K) { K.rush(0.24, 1150, (f) => K.hurt(f, 75, { tone: 'eng', crit: 0.3 }), 'kilat'); } },
  scythe: { name: 'SABIT', tone: 'jam', melee: 108, rate: 0.5, info: 'Nebas sekeliling badan. Tiap kena, HP nambah dikit.', cd: 7,
    hit(K) { const got = swing(K, { g: 'scythe', reach: 108, wide: 3.2, dmg: 25, knock: 40, tone: 'jam', parry: 1 }); K.heal(Math.min(3, got.length) * 0.8); },
    skill: 'SABIT BADAI', desc: 'Muter 1,4 detik sambil jalan, nyedot HP', use(K) { K.later(0.12, 12, (i) => { const got = K.round(K.P.x, K.P.y, 135); for (const f of got) K.hurt(f, 14, { tone: 'jam' }); K.heal(Math.min(3, got.length) * 0.5); K.parry(130); K.say('spin', { i, tone: 'jam', R: 122 }); }); } },
  trident: { name: 'TRISULA', tone: 'eng', melee: 138, rate: 0.42, info: 'Tusukan panjang, tembus ke belakang.', cd: 5,
    hit(K) { thrust(K, { g: 'trident', reach: 142, pad: 16, dmg: 27, knock: 60, tone: 'eng' }); },
    skill: 'TRISULA PENEMBUS', desc: 'Lempar 3 trisula tembus', use(K) { for (const q of [-0.22, 0, 0.22]) K.fire({ a: K.aim() + q, v: 620, life: 1, dmg: 46, tone: 'eng', look: 'spear', r: 13, pierce: 1, knock: 120 }); } },
  lance: { name: 'TOMBAK', tone: 'kin', melee: 146, rate: 0.46, info: 'Tusukan paling jauh, kadang nyetrum.', cd: 6,
    hit(K) { thrust(K, { g: 'lance', reach: 150, pad: 14, dmg: 29, knock: 90, tone: 'kin', stunP: 0.2 }); },
    skill: 'SERUDUK TOMBAK', desc: 'Nyeruduk, semua yang ketabrak pingsan', use(K) { K.rush(0.42, 760, (f) => K.hurt(f, 58, { knock: 420, stun: 1.4 }), 'seruduk'); } },
  pile: { name: 'PILE BUNKER', tone: 'ldk', melee: 82, rate: 0.78, info: 'Pelan tapi sekali pukul sakit banget.', cd: 7,
    hit(K) { const got = thrust(K, { g: 'pile', reach: 88, pad: 26, dmg: 62, knock: 320, tone: 'ldk' }); if (got.length) K.say('shake', { n: 7 }); },
    skill: 'LEDAKAN PILE', desc: 'Pasak meledak ke depan, musuh terpental', use(K) { const a = K.aim(); K.later(0.07, 4, (i) => K.blast(K.P.x + cos(a) * (60 + i * 52), K.P.y + sin(a) * (60 + i * 52), 62, 48)); } },
  hammer: { name: 'GODAM', tone: 'kin', melee: 92, rate: 0.62, info: 'Hantaman lebar, sering bikin pingsan.', cd: 7,
    hit(K) { swing(K, { g: 'hammer', reach: 92, wide: 1.5, dmg: 40, knock: 210, tone: 'kin', stunP: 0.3, parry: 1 }); },
    skill: 'HANTAM GEMPA', desc: 'Loncat, terus gempa yang bikin pingsan', use(K) { const p = K.spot(210); K.rush(0.3, Math.hypot(p.x - K.P.x, p.y - K.P.y) / 0.3, null, 'loncat', Math.atan2(p.y - K.P.y, p.x - K.P.x), () => { for (const f of K.round(K.P.x, K.P.y, 150)) K.hurt(f, 78, { knock: 160, stun: 1.6, from: K.P }); K.say('quake', { R: 150 }); }); } },
  axe: { name: 'KAPAK', tone: 'ldk', melee: 94, rate: 0.58, info: 'Sering kritikal, damage-nya dobel.', cd: 6,
    hit(K) { swing(K, { g: 'axe', reach: 94, wide: 1.15, dmg: 32, knock: 120, tone: 'ldk', crit: 0.35 }); },
    skill: 'BELAH BAJA', desc: 'Tanah kebelah lurus sampai ujung', use(K) { const a = K.aim(), x = K.P.x, y = K.P.y; K.later(0.045, 10, (i) => { const X = x + cos(a) * (50 + i * 42), Y = y + sin(a) * (50 + i * 42); if (!K.inside(X, Y)) return; for (const f of K.round(X, Y, 34)) if (!f.cut || f.cut < K.now() - 0.8) { f.cut = K.now(); K.hurt(f, 86, { knock: 120, crit: 0.35, tone: 'ldk' }); } K.say('crack', { x: X, y: Y, a }); }); } },
  chainsaw: { name: 'GERGAJI', tone: 'kin', melee: 82, rate: 0.1, info: 'Sayatan beruntun, musuh luka terus-terusan.', cd: 6,
    hit(K) { swing(K, { g: 'saw', reach: 82, wide: 0.9, dmg: 6.4, tone: 'kin', bleed: 1 }); },
    skill: 'GERGAJI MESIN', desc: 'Lempar 2 gergaji yang mantul di tembok', use(K) { for (const q of [-0.3, 0.3]) K.fire({ a: K.aim() + q, v: 430, life: 3.2, dmg: 20, tone: 'kin', look: 'saw', r: 17, bounce: 1, again: 0.25 }); } },
  drill: { name: 'BOR', tone: 'eng', melee: 100, rate: 0.12, info: 'Makin lama ngebor musuh yang sama, makin sakit.', cd: 6,
    hit(K) { const got = K.line(104, 18), f = got[0], P = K.P; P.heat = f && f === P.last ? Math.min(2.2, P.heat + 0.12) : 1; P.last = f; if (f) K.hurt(f, 6 * P.heat, { tone: 'eng' }); K.props(100, 0.5); K.say('thrust', { a: K.aim(), g: 'drill', tone: 'eng', reach: 104, got: !!f }); },
    skill: 'BOR PLASMA', desc: 'Ngebor maju, nyeret semua yang kena', use(K) { K.rush(0.65, 480, (f, first) => { f.x = K.P.x + cos(K.P.rush.a) * (f.r + 26); f.y = K.P.y + sin(K.P.rush.a) * (f.r + 20); K.hurt(f, first ? 30 : 9, { tone: 'eng' }); }, 'bor', null, null, 0.08); } },
  claw: { name: 'CAKAR', tone: 'kin', melee: 128, rate: 0.44, info: 'Narik musuh mendekat tiap kena.', cd: 7,
    hit(K) { const got = swing(K, { g: 'claw', reach: 128, wide: 0.8, dmg: 25, tone: 'kin', stunP: 0.18 }); for (const f of got) K.pull(f, 230); },
    skill: 'TARIK & REMUK', desc: 'Tarik semua musuh sekitar, terus remukin', use(K) { const all = K.round(K.P.x, K.P.y, 290); K.say('pull', { R: 290 }); for (const f of all) { K.pull(f, 900); K.hurt(f, 14, { stun: 0.9 }); } K.later(0.4, 1, () => { for (const f of K.round(K.P.x, K.P.y, 130)) K.hurt(f, 68, { knock: 260, from: K.P }); K.say('quake', { R: 120 }); }, 0.4); } },
  gatling: { name: 'GATLING', tone: 'kin', rate: 0.13, info: 'Makin lama ditahan, makin ngebut.', cd: 7, spin: 1,
    hit(K) { K.fire({ v: 580, life: 0.8, spread: 0.12, dmg: 6 }); },
    skill: 'BADAI PELURU', desc: 'Muter nyemburin peluru ke segala arah', use(K) { K.later(0.035, 44, (i) => { for (const q of [0, Math.PI]) K.fire({ a: i * 0.31 + q, v: 520, life: 0.75, dmg: 9, quiet: i % 3 }); }); } },
  cannon: { name: 'MERIAM', tone: 'ldk', rate: 0.55, info: 'Peluru gede yang meledak.', cd: 7,
    hit(K) { K.fire({ v: 500, life: 1, dmg: 29, tone: 'ldk', area: 46, big: 1, knock: 120 }); },
    skill: 'SALVO MERIAM', desc: '3 peluru raksasa beruntun', use(K) { K.later(0.2, 3, () => K.fire({ v: 560, life: 1.1, dmg: 56, tone: 'ldk', area: 84, big: 2 })); } },
  shotgun: { name: 'SHOTGUN', tone: 'kin', rate: 0.6, near: 210, info: 'Makin deket makin sakit, musuh kedorong.', cd: 6,
    hit(K) { for (let i = 0; i < 8; i++) K.fire({ a: K.aim() + (i / 7 - 0.5) * 0.6 + rr(-0.03, 0.03), v: 540, life: 0.36, dmg: 8, knock: 90, quiet: i }); K.say('shot', { a: K.aim(), g: 'shotgun', tone: 'kin', big: 1 }); },
    skill: 'TEMBAK SEBAR', desc: 'Ledakan gotri 360 derajat', use(K) { for (let w = 0; w < 2; w++) K.later(0.16, 1, () => { for (let i = 0; i < 26; i++) K.fire({ a: i * TAU / 26 + w * 0.12, v: 560, life: 0.42, dmg: 17, knock: 260, quiet: i }); K.say('ring', { R: 120, tone: 'kin' }); }, w * 0.18); } },
  rail: { name: 'RAILGUN', tone: 'eng', rate: 0.72, info: 'Tembus semua musuh yang segaris.', cd: 7,
    hit(K) { K.ray(K.aim(), 6, 40); },
    skill: 'RAIL PENEMBUS', desc: 'Isi daya, terus satu garis tebal nembus semua', use(K) { K.say('charge', { d: 0.35 }); K.later(0.35, 1, () => { K.ray(K.aim(), 24, 150, 1); K.say('shake', { n: 10 }); }, 0.35); } },
  sniper: { name: 'SNIPER', tone: 'kin', rate: 0.75, info: 'Makin jauh musuhnya, makin sakit.', cd: 7,
    hit(K) { K.fire({ v: 1050, life: 0.9, dmg: 34, far: 1, crit: 0.25, tone: 'kin', look: 'slug', r: 6, knock: 80 }); },
    skill: 'TEMBAKAN MAUT', desc: 'Kunci 5 sasaran, semuanya pasti kena', use(K) { const L = K.foes().sort((p, q) => q.hp - p.hp); if (!L.length) return; K.later(0.13, 5, (i) => { const f = L[i % L.length]; if (f.dead) return; K.say('lock', { x: f.x, y: f.y }); K.say('ray', { X: f.x, Y: f.y, w: 5, tone: 'kin' }); K.hurt(f, 52, { crit: 0.4 }); }); } },
  grenade: { name: 'GRANAT', tone: 'ldk', rate: 0.55, info: 'Dilempar ngelewatin tembok.', cd: 7,
    hit(K) { const p = K.spot(330); K.lob(p.x, p.y, 0.5, 30, 62); },
    skill: 'HUJAN GRANAT', desc: '10 granat jatuh di sekitar sasaran', use(K) { K.later(0.08, 10, (i) => { const p = K.spot(360); K.lob(p.x + rr(-80, 80) * (i ? 1 : 0), p.y + rr(-60, 60) * (i ? 1 : 0), 0.6, 30, 62); }); } },
  rocket: { name: 'ROKET', tone: 'ldk', rate: 0.5, info: 'Ledakannya paling lebar.', cd: 7,
    hit(K) { K.fire({ v: 380, life: 1.5, dmg: 26, tone: 'ldk', area: 66, look: 'rocket', big: 1, home: 1.5 }); },
    skill: 'SALVO ROKET', desc: '7 roket nyebar kayak kipas', use(K) { const a = K.aim(); K.later(0.05, 7, (i) => K.fire({ a: a + (i - 3) * 0.2, v: 420, life: 1.4, dmg: 34, tone: 'ldk', area: 62, look: 'rocket', big: 1 })); } },
  missile: { name: 'RUDAL', tone: 'ldk', rate: 0.42, info: 'Ngejar musuh sendiri.', cd: 7,
    hit(K, n) { K.fire({ a: K.aim() + (n % 2 ? 0.5 : -0.5), v: 360, life: 2, dmg: 22, tone: 'ldk', area: 30, look: 'rocket', home: 8 }); },
    skill: 'RUDAL PEMBURU', desc: '12 rudal kecil ngejar semua musuh', use(K) { K.later(0.05, 12, (i) => K.fire({ a: i * TAU / 12, v: 330, life: 2.6, dmg: 20, tone: 'ldk', area: 32, look: 'rocket', home: 9 })); } },
  flamer: { name: 'SEMBUR API', tone: 'ldk', rate: 0.05, near: 170, info: 'Musuh kebakar, apinya nempel.', cd: 7,
    hit(K) { K.fire({ v: 350, life: 0.5, spread: 0.32, dmg: 2.6, tone: 'ldk', look: 'fire', r: 13, pierce: 1, burn: 1 }); },
    skill: 'LIDAH API', desc: 'Lantai di depan kebakar 4 detik', use(K) { const a = K.aim(), x = K.P.x, y = K.P.y; K.later(0.05, 8, (i) => { for (const q of [-0.35, 0, 0.35]) { const X = x + cos(a + q) * (60 + i * 30), Y = y + sin(a + q) * (60 + i * 30); if (K.inside(X, Y)) K.zone(X, Y, 26, 4, 8, 'api'); } for (const f of K.round(x + cos(a) * (60 + i * 30), y + sin(a) * (60 + i * 30), 60)) K.hurt(f, 9, { tone: 'ldk', burn: 1 }); }); } },
  beam: { name: 'BEAM', tone: 'eng', rate: 0.09, info: 'Sinar nyambung terus, nggak pernah meleset.', cd: 8,
    hit(K) { K.ray(K.aim(), 4, 4.8, 0, 1); },
    skill: 'HEAVY BEAM', desc: 'Sinar raksasa 1,6 detik, bisa disapu', use(K) { K.later(0.08, 20, () => K.ray(K.aim(), 26, 13, 2)); } },
  pulse: { name: 'LASER DENYUT', tone: 'jam', rate: 0.3, info: 'Dua laser sekali tembak, tembus satu musuh.', cd: 6,
    hit(K) { const a = K.aim(); for (const q of [-7, 7]) K.fire({ a, off: q, v: 720, life: 0.7, dmg: 10, tone: 'jam', look: 'laser', r: 6, pierce: 2, quiet: q > 0 }); },
    skill: 'RENTETAN LASER', desc: '24 laser nyapu ke depan', use(K) { const a = K.aim(); K.later(0.035, 24, (i) => K.fire({ a: a + sin(i * 0.55) * 0.55, v: 760, life: 0.7, dmg: 16, tone: 'jam', look: 'laser', r: 6, pierce: 2, quiet: i % 2 })); } },
  plasma: { name: 'PLASMA', tone: 'shield', rate: 0.42, info: 'Ninggalin genangan plasma di lantai.', cd: 8,
    hit(K) { K.fire({ v: 380, life: 1, dmg: 18, tone: 'shield', area: 36, look: 'orb', r: 8, pool: 1 }); },
    skill: 'BOLA PLASMA', desc: 'Bola raksasa nyetrum sekitarnya, terus meledak', use(K) { K.fire({ v: 130, life: 2.4, dmg: 85, tone: 'shield', area: 120, look: 'orb', r: 26, zap: 1, ghost: 1 }); } },
  arc: { name: 'PETIR', tone: 'eng', rate: 0.26, reach: 270, info: 'Petir loncat ke 3 musuh.', cd: 7,
    hit(K) { K.chain(270, 3, 12, 0.1); },
    skill: 'RANTAI PETIR', desc: 'Petir nyambar semua musuh berkali-kali', use(K) { K.later(0.16, 5, () => { for (const f of K.foes().slice(0, 8)) { K.say('strike', { x: f.x, y: f.y }); K.hurt(f, 24, { tone: 'eng', stun: 0.35 }); } }); } },
  junk: { name: 'PUKUL ASAL', tone: 'kin', melee: 80, rate: 0.4, info: 'Asal pukul, yang penting kena.', cd: 5,
    hit(K) { swing(K, { g: 'hammer', reach: 80, wide: 1.2, dmg: rr(12, 30), knock: 120, tone: 'kin' }); },
    skill: 'PUKUL NGAWUR', desc: 'Mukul ke mana-mana', use(K) { K.later(0.1, 7, (i) => { for (const f of K.round(K.P.x, K.P.y, 110)) K.hurt(f, 15, { knock: 80, from: K.P }); K.say('spin', { i, tone: 'kin', R: 96 }); }); } },
};

export const LEFT = {
  shield: { name: 'TAHAN BARIS', desc: 'Perisai depan 3 detik: peluru mantul balik', cd: 9, use(K) { K.P.guard = 3; for (const f of K.cone(90, 1.2)) K.hurt(f, 26, { knock: 340, stun: 0.6 }); K.say('guard', {}); } },
  eshield: { name: 'KUBAH ENERGI', desc: 'Kubah nahan damage dari semua arah, terus meledak', cd: 10, use(K) { K.P.bar = K.P.barMax = K.P.max * 0.35; K.P.barT = 4; K.P.barHit = 60; K.say('dome', {}); } },
};
export const TURRET = {
  rail: { name: 'RAILGUN', desc: 'Satu garis tembus dari atap', cd: 7, use(K) { K.say('charge', { d: 0.25 }); K.later(0.25, 1, () => { const p = K.spot(600); K.ray(Math.atan2(p.y - K.P.y, p.x - K.P.x), 14, 105, 1); }, 0.25); } },
  missile: { name: 'HUJAN RUDAL', desc: 'Semua musuh dijatuhin rudal', cd: 9, use(K) { const L = K.foes(); K.later(0.07, 12, (i) => { const f = L[i % (L.length || 1)], p = f && !f.dead ? f : K.spot(300); K.lob(p.x + rr(-24, 24), p.y + rr(-20, 20), 0.55, 27, 52, 1); }); } },
  mortar: { name: 'MORTIR', desc: '4 peluru gede, lantainya kebakar', cd: 8, use(K) { K.later(0.16, 4, (i) => { const p = K.spot(420); K.lob(p.x + (i ? rr(-60, 60) : 0), p.y + (i ? rr(-50, 50) : 0), 0.75, 38, 74, 2); }); } },
  mg: { name: 'SAPU PELURU', desc: 'Turret nembak sendiri 5 detik', cd: 9, use(K) { K.later(0.1, 50, () => { const f = K.closest(520); if (f) K.fire({ a: Math.atan2(f.y - K.P.y, f.x - K.P.x), v: 640, life: 0.8, spread: 0.1, dmg: 6.5, up: 1 }); }); } },
  cannon: { name: 'SALVO', desc: '2 peluru meriam berat', cd: 6, use(K) { K.later(0.22, 2, () => { const p = K.spot(500); K.fire({ a: Math.atan2(p.y - K.P.y, p.x - K.P.x), v: 620, life: 1, dmg: 62, tone: 'ldk', area: 60, big: 2, up: 1 }); }); } },
  dish: { name: 'PINDAI TARGET', desc: 'Damage naik 40% selama 6 detik', cd: 12, use(K) { K.P.buff = 6; K.say('scan', {}); } },
  junk: { name: 'LEMPAR RONGSOK', desc: 'Lempar rongsokan yang meledak', cd: 6, use(K) { const p = K.spot(360); K.lob(p.x, p.y, 0.5, 60, 60); } },
};
export const MODUL = {
  pack: { name: 'PERBAIKAN', desc: 'HP balik 30%', cd: 16, use(K) { K.heal(K.P.max * 0.3, 1); K.say('fix', {}); } },
  antenna: { name: 'PENGACAU SINYAL', desc: 'Peluru musuh ilang, musuh lemot 4 detik', cd: 12, use(K) { K.wipe(900); for (const f of K.foes()) { f.slow = 4; if (f.act && f.k !== 'boss') { f.act = null; f.cd = 1.5; } } K.say('jam', {}); } },
  drone: { name: 'SERANGAN DRONE', desc: '3 drone bantu nyerang 8 detik', cd: 12, use(K) { for (let i = 0; i < 3; i++) K.fire({ a: i * 2.1, v: 270, life: 8, dmg: 10, tone: 'eng', look: 'wasp', r: 9, home: 9, ghost: 1, again: 0.3 }); } },
  plate: { name: 'PELAT DARURAT', desc: 'Pelat baja nahan damage 40% HP', cd: 13, use(K) { K.P.bar = K.P.barMax = K.P.max * 0.4; K.P.barT = 8; K.P.barHit = 0; K.P.spike = 0; K.say('dome', { plate: 1 }); } },
};

// pick 1 of 3 after a cleared room; they only last for the run and make the machine's own parts better
export const CHIP = {
  atk: { col: '#ff7a3a', name: 'AMUNISI TAJAM', desc: 'Semua damage +20%', add: (P) => { P.atk *= 1.2; } },
  cd: { col: '#7fe6ff', name: 'PENDINGIN', desc: 'Skill lebih cepet siap 20%', add: (P) => { P.cdK *= 0.8; } },
  hp: { col: '#5bff9b', name: 'PLAT TEBEL', desc: 'HP maksimal +30%, langsung pulih segitu', add: (P) => { const n = Math.round(P.max * 0.3); P.max += n; P.hp += n; } },
  rate: { col: '#ffcf5a', name: 'GEAR CEPET', desc: 'Serangan biasa 18% lebih cepet', add: (P) => { P.rateK *= 0.82; } },
  spd: { col: '#7fe6ff', name: 'OLI RACING', desc: 'Jalan 14% lebih cepet, dash lebih cepet siap', add: (P) => { P.spdK *= 1.14; P.dashK *= 0.75; } },
  crit: { col: '#ff5a6a', name: 'BIDIKAN MAUT', desc: 'Peluang kritikal +18%', add: (P) => { P.crit += 0.18; } },
  burn: { col: '#ff7a3a', name: 'PELURU PANAS', desc: 'Semua serangan bikin musuh kebakar', one: 1, add: (P) => { P.hot = 1; } },
  leech: { col: '#5bff9b', name: 'SEDOT OLI', desc: 'Tiap musuh hancur, HP +5', add: (P) => { P.leech += 5 * P.k0; } },
  armor: { col: '#5aa8ff', name: 'TAMENG CADANGAN', desc: 'Tameng +25 dan lebih cepet pulih', add: (P) => { P.arMax += 25 * P.k0; P.ar = P.arMax; P.arK *= 0.75; } },
  dash: { col: '#ff7a3a', name: 'DASH MELEDAK', desc: 'Dash ngeledakin tempat asal lu', one: 1, add: (P) => { P.bang = 1; } },
  ult: { col: '#5aa8ff', name: 'BATERAI EKSTRA', desc: 'Ulti ngisi 40% lebih cepet', add: (P) => { P.enK *= 1.4; } },
};

// ---- second and third skills. Which one a part carries is fixed by the part itself (variantOf), so two different gatlings can bring different skills.
// art = [picture, background] for icons.js
const toAim = (K, R) => { const p = K.spot(R); return Math.atan2(p.y - K.P.y, p.x - K.P.x); };
const spin = (K, n, every, R, dmg, tone, o = {}) => K.later(every, n, (i) => { for (const f of K.round(K.P.x, K.P.y, R + 10)) K.hurt(f, dmg, { tone, ...o }); K.say('spin', { i, tone, R }); });
const ALT = {
  arm: {
    blade: [{ skill: 'BADAI BILAH', desc: '12 bilah cahaya nyebar ke segala arah', cd: 6, art: ['ring', 'blue'], use(K) { for (let i = 0; i < 12; i++) K.fire({ a: K.aim() + i * TAU / 12, v: 480, life: 0.8, dmg: 44, tone: 'eng', look: 'wave', r: 18, pierce: 1, quiet: i }); } }],
    scythe: [{ skill: 'SABIT PEMBURU', desc: '3 sabit ngejar musuh sambil nyedot HP', cd: 8, art: ['saw', 'pink'], use(K) { for (const q of [-0.8, 0, 0.8]) K.fire({ a: K.aim() + q, v: 340, life: 3, dmg: 17, tone: 'jam', look: 'saw', r: 15, home: 5, ghost: 1, again: 0.3, sip: 0.6 }); } }],
    trident: [{ skill: 'TRISULA PETIR', desc: 'Petir nyambar berderet ke depan, musuh kesetrum', cd: 7, art: ['bolt', 'blue'], use(K) { const a = K.aim(), x = K.P.x, y = K.P.y; K.later(0.08, 7, (i) => { const X = x + cos(a) * (70 + i * 55), Y = y + sin(a) * (70 + i * 55); if (!K.inside(X, Y)) return; K.say('strike', { x: X, y: Y }); for (const f of K.round(X, Y, 58)) K.hurt(f, 42, { tone: 'eng', stun: 0.8 }); }); } }],
    lance: [{ skill: 'HUJAN TOMBAK', desc: '9 tombak jatuh dari langit', cd: 8, art: ['rain', 'gold'], use(K) { K.later(0.08, 9, (i) => { const L = K.foes(), f = L[i % (L.length || 1)] || K.spot(300); K.lob(f.x + rr(-20, 20), f.y + rr(-16, 16), 0.45, 40, 46, 1); }); } }],
    pile: [{ skill: 'PASAK BUMI', desc: 'Lantai diremukin, semua di sekitar pingsan', cd: 8, art: ['quake', 'fire'], use(K) { K.later(0.28, 3, (i) => { const R = 110 + i * 45; for (const f of K.round(K.P.x, K.P.y, R)) K.hurt(f, 42, { knock: 90, stun: 0.9, tone: 'ldk', from: K.P }); K.say('quake', { R }); }); } }],
    hammer: [{ skill: 'GODAM PUTAR', desc: 'Muter kayak gasing, musuh mental', cd: 7, art: ['spin', 'gold'], use(K) { spin(K, 11, 0.11, 118, 17, 'kin', { knock: 230, from: K.P }); K.wipe(150); } }],
    axe: [{ skill: 'KAPAK TERBANG', desc: 'Lempar 3 kapak yang mantul, sering kritikal', cd: 7, art: ['saw', 'fire'], use(K) { for (const q of [-0.35, 0, 0.35]) K.fire({ a: K.aim() + q, v: 520, life: 2.2, dmg: 28, tone: 'ldk', look: 'saw', r: 15, bounce: 1, again: 0.3, crit: 0.4 }); } }],
    chainsaw: [{ skill: 'RODA GERGAJI', desc: 'Ngegas ke depan, yang ketabrak kegergaji', cd: 7, art: ['rush', 'steel'], use(K) { K.rush(0.8, 520, (f) => K.hurt(f, 17, { tone: 'kin', bleed: 1 }), 'seruduk', null, null, 0.08); } }],
    drill: [{ skill: 'BOR TANAH', desc: 'Tanah pecah ke 3 arah', cd: 7, art: ['quake', 'blue'], use(K) { const a0 = K.aim(), x = K.P.x, y = K.P.y; K.later(0.05, 8, (i) => { for (const q of [-0.5, 0, 0.5]) { const a = a0 + q, X = x + cos(a) * (50 + i * 44), Y = y + sin(a) * (50 + i * 44); if (!K.inside(X, Y)) continue; for (const f of K.round(X, Y, 26)) K.hurt(f, 30, { tone: 'ldk', knock: 60 }); K.say('crack', { x: X, y: Y, a }); } }); } }],
    claw: [{ skill: 'TERKAM', desc: 'Nerkam musuh, terus nyakar 8 kali', cd: 7, art: ['rush', 'gold'], use(K) { const p = K.spot(300), d = Math.hypot(p.x - K.P.x, p.y - K.P.y); K.rush(0.22, Math.max(200, d - 40) / 0.22, null, 'loncat', toAim(K, 300), () => K.later(0.08, 8, () => { for (const f of K.cone(140, 1.5)) K.hurt(f, 18, { tone: 'kin', crit: 0.2 }); K.say('slash', { a: K.aim(), g: 'claw', tone: 'kin', got: true, reach: 128, wide: 0.8 }); })); } }],
    gatling: [{ skill: 'POS GATLING', desc: 'Pasang menara yang nembak sendiri 8 detik', cd: 10, art: ['tower', 'gold'], use(K) { K.zone(K.P.x + cos(K.aim()) * 44, K.P.y + sin(K.aim()) * 34, 16, 8, 7, 'menara'); K.say('land', { x: K.P.x, y: K.P.y }); } }],
    cannon: [{ skill: 'PELURU NAPALM', desc: '4 bom api, lantainya kebakar lama', cd: 8, art: ['fire', 'fire'], use(K) { K.later(0.13, 4, (i) => { const p = K.spot(400); K.lob(p.x + (i ? rr(-80, 80) : 0), p.y + (i ? rr(-60, 60) : 0), 0.6, 38, 74, 2); }); } }],
    shotgun: [{ skill: 'TEMBAK MUNDUR', desc: 'Ledakan gede ke depan, lu kelempar mundur aman', cd: 6, art: ['burst', 'gold'], use(K) { const a = K.aim(); for (let i = 0; i < 18; i++) K.fire({ a: a + (i / 17 - 0.5) * 1.2, v: 620, life: 0.45, dmg: 19, knock: 320, quiet: i }); K.say('shot', { a, g: 'shotgun', tone: 'kin', big: 1 }); K.rush(0.2, 700, null, 'kilat', a + Math.PI); } }],
    rail: [{ skill: 'RAIL SILANG', desc: '8 garis tembus ke segala arah', cd: 8, art: ['cross', 'blue'], use(K) { K.say('charge', { d: 0.3 }); K.later(0.14, 2, (n) => { for (let i = 0; i < 4; i++) K.ray(K.aim() + i * Math.PI / 2 + n * Math.PI / 4, 13, 70, 1); K.say('shake', { n: 8 }); }, 0.3); } }],
    sniper: [{ skill: 'PELURU PANTUL', desc: '3 peluru tajam mantul-mantul di tembok', cd: 7, art: ['bounce', 'red'], use(K) { for (const q of [-0.25, 0, 0.25]) K.fire({ a: K.aim() + q, v: 900, life: 1.8, dmg: 38, tone: 'kin', look: 'slug', r: 8, bounce: 1, again: 0.2, crit: 0.3 }); } }],
    grenade: [{ skill: 'LADANG RANJAU', desc: 'Sebar 7 ranjau, meledak pas diinjek', cd: 9, art: ['mine', 'fire'], use(K) { for (let i = 0; i < 7; i++) { const a = K.aim() + i * TAU / 7, d = i ? 95 : 60; K.zone(K.P.x + cos(a) * d, K.P.y + sin(a) * d * 0.8, 72, 14, 62, 'ranjau'); } K.say('ring', { R: 110, tone: 'ldk' }); } }],
    rocket: [{ skill: 'ROKET NAGA', desc: 'Satu roket raksasa, ledakannya pecah lagi', cd: 9, art: ['giant', 'fire'], use(K) { K.fire({ v: 300, life: 2.2, dmg: 110, tone: 'ldk', area: 130, look: 'rocket', big: 1, r: 12, home: 3, split: 6 }); } }],
    missile: [{ skill: 'RUDAL PECAH', desc: '3 rudal yang pecah jadi bom kecil', cd: 8, art: ['burst', 'fire'], use(K) { for (const q of [-0.6, 0, 0.6]) K.fire({ a: K.aim() + q, v: 380, life: 1.8, dmg: 46, tone: 'ldk', area: 58, look: 'rocket', big: 1, home: 7, split: 5 }); } }],
    flamer: [{ skill: 'CINCIN API', desc: 'Lingkaran api ngelindungin lu 5 detik', cd: 9, art: ['fire', 'gold'], use(K) { K.later(0.28, 18, (i) => { for (let j = 0; j < 7; j++) { const a = j * TAU / 7 + i * 0.35, x = K.P.x + cos(a) * 88, y = K.P.y + sin(a) * 68; if (K.inside(x, y)) K.zone(x, y, 24, 0.45, 13, 'api'); } K.wipe(70); }); } }],
    beam: [{ skill: 'SAPU CAHAYA', desc: 'Sinar muter satu putaran penuh', cd: 9, art: ['spin', 'blue'], use(K) { const a = K.aim(); K.later(0.06, 24, (i) => K.ray(a + i * TAU / 22, 18, 21, 2)); } }],
    pulse: [{ skill: 'SPIRAL LASER', desc: '48 laser muter ke segala arah', cd: 7, art: ['spiral', 'pink'], use(K) { K.later(0.03, 24, (i) => { for (const q of [0, Math.PI]) K.fire({ a: i * 0.4 + q, v: 620, life: 0.8, dmg: 16, tone: 'jam', look: 'laser', r: 6, pierce: 2, quiet: i % 3 || q }); }); } }],
    plasma: [{ skill: 'LUBANG PLASMA', desc: 'Musuh kesedot ke satu titik, terus meledak', cd: 10, art: ['hole', 'pink'], use(K) { const p = K.spot(360); K.zone(p.x, p.y, 135, 2.2, 9, 'lubang', { end: 75 }); } }],
    arc: [{ skill: 'KUBAH PETIR', desc: '4 detik nyetrum semua yang deketin lu', cd: 9, art: ['dome', 'blue'], use(K) { K.later(0.25, 16, () => { K.chain(210, 4, 15, 0.25, 1); }); K.say('ring', { R: 190, tone: 'eng' }); } }],
    junk: [{ skill: 'LEMPAR SEMUANYA', desc: 'Apa aja dilempar, semuanya meledak', cd: 6, art: ['rain', 'steel'], use(K) { K.later(0.07, 9, () => { const p = K.spot(330); K.lob(p.x + rr(-90, 90), p.y + rr(-70, 70), 0.5, rr(16, 46), 52); }); } }],
  },
  left: {
    shield: [
      { name: 'LEMPAR PERISAI', desc: 'Perisai mantul dari musuh ke musuh', cd: 8, art: ['bounce', 'steel'], use(K) { K.fire({ v: 600, life: 3.4, dmg: 34, tone: 'shield', look: 'saw', r: 18, home: 6, ghost: 1, again: 0.28, knock: 160, stun: 0.5 }); } },
      { name: 'SERUDUK PERISAI', desc: 'Maju nahan peluru, yang ketabrak pingsan', cd: 8, art: ['rush', 'gold'], use(K) { K.P.guard = 1.6; K.rush(0.45, 700, (f) => K.hurt(f, 48, { knock: 460, stun: 1.6 }), 'seruduk'); } },
      { name: 'TEMBOK BAJA', desc: 'Dorong semua musuh, terus kebal sebentar', cd: 11, art: ['wall', 'steel'], use(K) { for (const f of K.round(K.P.x, K.P.y, 190)) K.hurt(f, 30, { knock: 700, stun: 0.8, from: K.P }); K.P.wide = 2.2; K.say('ring', { R: 190, tone: 'kin' }); } }],
    eshield: [
      { name: 'DENYUT ENERGI', desc: 'Peluru musuh ilang, musuh kesetrum mundur', cd: 9, art: ['ring', 'ice'], use(K) { K.wipe(420); for (const f of K.round(K.P.x, K.P.y, 230)) K.hurt(f, 46, { knock: 420, stun: 0.6, tone: 'shield', from: K.P }); K.say('ring', { R: 230, tone: 'shield' }); } },
      { name: 'CERMIN ENERGI', desc: '3 detik kebal, semua peluru mantul balik', cd: 12, art: ['mirror', 'ice'], use(K) { K.P.wide = 3; K.say('dome', {}); } },
      { name: 'SEDOT ENERGI', desc: 'Nyedot tenaga musuh jadi perisai lu', cd: 10, art: ['drain', 'green'], use(K) { const L = K.round(K.P.x, K.P.y, 260); for (const f of L) { K.say('bolt', { x: f.x, y: f.y, X: K.P.x, Y: K.P.y }); K.hurt(f, 30, { tone: 'shield' }); f.slow = 2; } K.P.bar = K.P.barMax = K.P.max * Math.min(0.6, 0.15 + L.length * 0.1); K.P.barT = 6; K.P.barHit = 30; K.say('dome', {}); } }],
  },
  turret: {
    rail: [{ name: 'RAIL BERUNTUN', desc: '5 garis tembus, tiap garis beda sasaran', cd: 8, art: ['cross', 'ice'], use(K) { K.later(0.15, 5, (i) => { const L = K.foes(), f = L[i % (L.length || 1)] || K.spot(500); K.ray(Math.atan2(f.y - K.P.y, f.x - K.P.x), 9, 44, 1); }); } }],
    missile: [{ name: 'RUDAL SPIRAL', desc: '10 rudal muter dulu, terus nyamber musuh', cd: 9, art: ['spiral', 'fire'], use(K) { K.later(0.07, 10, (i) => K.fire({ a: i * 0.9, v: 320, life: 2.8, dmg: 26, tone: 'ldk', area: 40, look: 'rocket', home: 6 + i * 0.4, up: 1 })); } }],
    mortar: [{ name: 'MORTIR BEKU', desc: '3 bom es, musuh di situ jadi lemot', cd: 8, art: ['ice', 'ice'], use(K) { K.later(0.15, 3, (i) => { const p = K.spot(420); K.lob(p.x + (i ? rr(-90, 90) : 0), p.y + (i ? rr(-60, 60) : 0), 0.65, 40, 72, 3); }); } }],
    mg: [{ name: 'MENARA CADANGAN', desc: 'Turunin menara yang bantu nembak 9 detik', cd: 11, art: ['tower', 'steel'], use(K) { K.zone(K.P.x - cos(K.aim()) * 30, K.P.y - sin(K.aim()) * 24, 16, 9, 6.5, 'menara'); K.say('land', { x: K.P.x, y: K.P.y }); } }],
    cannon: [{ name: 'PELURU GODAM', desc: 'Satu peluru segede gaban, musuh mental pingsan', cd: 8, art: ['giant', 'gold'], use(K) { K.fire({ a: toAim(K, 500), v: 420, life: 1.6, dmg: 95, tone: 'ldk', area: 105, big: 2, r: 14, up: 1, pool: 2 }); K.say('shake', { n: 6 }); } }],
    dish: [{ name: 'TANDA TEMBAK', desc: 'Panggil 7 petir satelit ke musuh paling tebel', cd: 11, art: ['bolt', 'gold'], use(K) { K.later(0.22, 7, () => { const f = K.foes().sort((a, b) => b.hp - a.hp)[0]; if (!f) return; K.say('strike', { x: f.x, y: f.y }); for (const g of K.round(f.x, f.y, 50)) K.hurt(g, 34, { tone: 'eng' }); }); } }],
    junk: [{ name: 'HUJAN BAUT', desc: 'Baut nyebar ke segala arah', cd: 6, art: ['ring', 'steel'], use(K) { for (let i = 0; i < 30; i++) K.fire({ a: i * TAU / 30, v: rr(420, 600), life: 0.7, dmg: 15, up: 1, quiet: i }); } }],
  },
  modul: {
    pack: [
      { name: 'NANO REGEN', desc: 'HP balik pelan-pelan 6 detik, jalan lebih cepet', cd: 15, art: ['drain', 'gold'], use(K) { K.P.heal = 6; K.P.fast = 1; K.say('fix', {}); } },
      { name: 'BENGKEL KILAT', desc: 'Semua mesin di skuad pulih 14% HP', cd: 18, art: ['team', 'green'], use(K) { K.team(0.14); K.say('fix', {}); } }],
    antenna: [
      { name: 'BADAI STATIS', desc: 'Petir loncat ke 8 musuh, bikin kesetrum', cd: 11, art: ['bolt', 'pink'], use(K) { K.later(0.3, 3, () => K.chain(420, 8, 30, 0.6, 1)); } },
      { name: 'TANDA BURUAN', desc: 'Semua musuh kena damage 35% lebih sakit, 6 detik', cd: 13, art: ['mark', 'red'], use(K) { for (const f of K.foes()) { f.mark = 6; K.say('lock', { x: f.x, y: f.y }); } K.say('scan', { quiet: 1 }); } }],
    drone: [
      { name: 'DRONE BOM', desc: '6 drone nabrak musuh terus meledak', cd: 11, art: ['burst', 'pink'], use(K) { K.later(0.09, 6, (i) => K.fire({ a: K.aim() + (i - 2.5) * 0.4, v: 340, life: 3, dmg: 46, tone: 'ldk', area: 62, look: 'rocket', big: 1, home: 8, up: 1 })); } },
      { name: 'DRONE PERAWAT', desc: '2 drone nembak sambil benerin mesin lu', cd: 15, art: ['team', 'blue'], use(K) { K.P.heal = 5; K.P.fast = 0; for (let i = 0; i < 2; i++) K.fire({ a: i * 3.1, v: 270, life: 7, dmg: 11, tone: 'eng', look: 'wasp', r: 9, home: 9, ghost: 1, again: 0.3 }); } }],
    plate: [
      { name: 'PELAT DURI', desc: 'Pelat berduri, yang nempel ikut sakit', cd: 13, art: ['mirror', 'red'], use(K) { K.P.bar = K.P.barMax = K.P.max * 0.3; K.P.barT = 7; K.P.barHit = 0; K.P.spike = 1; K.say('dome', { plate: 1 }); } },
      { name: 'LEDAKAN PELAT', desc: 'Pelatnya dilempar ke segala arah, musuh mental', cd: 11, art: ['burst', 'steel'], use(K) { for (let i = 0; i < 16; i++) K.fire({ a: i * TAU / 16, v: 500, life: 0.6, dmg: 36, knock: 380, tone: 'kin', look: 'wave', r: 12, pierce: 2, quiet: i }); K.P.bar = K.P.barMax = K.P.max * 0.15; K.P.barT = 4; K.P.barHit = 0; K.say('ring', { R: 130, tone: 'kin' }); } }],
  },
};
const GROUP = new Map([[ARM, 'arm'], [LEFT, 'left'], [TURRET, 'turret'], [MODUL, 'modul']]);
// key = kind, or kind~n for one of the other skills
export function partOf(T, key = '') { const [kind, n] = String(key).split('~'), k = T[kind] ? kind : T.junk ? 'junk' : Object.keys(T)[0], alt = n && ALT[GROUP.get(T)][k]?.[n - 1]; return alt ? { ...T[k], ...alt } : T[k]; }
export function variantOf(T, kind, id) { const k = T[kind] ? kind : T.junk ? 'junk' : Object.keys(T)[0], n = (ALT[GROUP.get(T)][k]?.length || 0) + 1; let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; const v = ((h ^ (h >>> 13)) >>> 0) % n; return v ? `${k}~${v}` : k; }
export const ALTS = ALT;

// what a machine does the moment it is swapped in, by its role
export const ROLE = {
  TANKER: { name: 'AEGIS FIELD', desc: 'Dateng bawa perisai 30% HP', cd: 14, use(K) { K.P.bar = K.P.barMax = K.P.max * 0.3; K.P.barT = 6; K.P.barHit = 40; K.say('dome', {}); } },
  ASSASSIN: { name: 'GHOST DRIVE', desc: 'Nyamber musuh yang HP-nya paling dikit', cd: 12, use(K) { const f = K.foes().sort((a, b) => a.hp - b.hp)[0]; K.P.inv = 1.4; if (!f) return; const d = Math.hypot(f.x - K.P.x, f.y - K.P.y); K.rush(0.18, Math.min(1400, d / 0.18), (g) => K.hurt(g, 95, { crit: 0.5, tone: 'jam' }), 'kilat', Math.atan2(f.y - K.P.y, f.x - K.P.x)); } },
  BRAWLER: { name: 'BREAKER RUSH', desc: 'Dateng langsung nubruk, musuh pingsan', cd: 12, use(K) { K.rush(0.3, 800, (f) => K.hurt(f, 70, { knock: 380, stun: 1 }), 'seruduk', toAim(K, 400)); } },
  ARTILLERY: { name: 'SATURATION STRIKE', desc: '6 bom jatuh pas dia masuk', cd: 14, use(K) { K.later(0.09, 6, (i) => { const L = K.foes(), f = L[i % (L.length || 1)] || K.spot(300); K.lob(f.x + rr(-26, 26), f.y + rr(-20, 20), 0.5, 36, 60, 1); }, 0, 1); } },
  MARKSMAN: { name: 'DEADEYE LOCK', desc: 'Satu tembakan nembus segaris', cd: 12, use(K) { K.say('charge', { d: 0.2 }); K.later(0.2, 1, () => K.ray(toAim(K, 600), 14, 120, 1), 0.2, 1); } },
  SUPPORT: { name: 'REPAIR SWARM', desc: 'Semua mesin pulih 10% HP', cd: 18, use(K) { K.team(0.1); K.say('fix', {}); } },
  DISRUPTOR: { name: 'EMP SNARE', desc: 'Peluru musuh ilang, musuh lemot', cd: 14, use(K) { K.wipe(900); for (const f of K.foes()) { f.slow = 4; K.hurt(f, 16, { tone: 'jam', stun: 0.5 }); } K.say('jam', {}); } },
  COMMANDER: { name: 'DEPLOY WING', desc: 'Bawa 2 drone tempur 8 detik', cd: 14, use(K) { for (let i = 0; i < 2; i++) K.fire({ a: i * 3.1, v: 270, life: 8, dmg: 10, tone: 'eng', look: 'wasp', r: 9, home: 9, ghost: 1, again: 0.3 }); } },
};
