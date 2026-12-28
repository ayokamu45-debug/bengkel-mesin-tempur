// SPELL (v14): powers the player fires by hand during a battle. Won from their own chest in TOKO; a spare copy goes
// into the level. This file holds the list and the draw; js/rts.js decides what they do on the field.
// aim: the player picks a spot (true) or it works on the whole army (false). cd in battle seconds, r = half width.
// damage = ATK of the squad (average of its machines, so tier, level and parts all count) x HIT x the spell's own level
export const HIT = { bom: 4, lubang: 20, satelit: 14, meteor: 11, beku: 2 };
// one cast takes at most this share of the enemy base's HP, however strong the squad is: the machines have to win the battle
export const SIEGE = { bom: 0.06, satelit: 0.12, meteor: 0.16 };
const pc = (x) => `${Math.round(x * 100)}% ATK`;
const S = (key, name, tier, cd, aim, r, col, text, art) => ({ key, name, tier, cd, aim, r, col, text, art });
export const SPELLS = Object.fromEntries([
  S('bom', 'BOM UDARA', 'BIASA', 16, true, 170, '#ffb14a', (k) => `5 bom jatuh berjejer, tiap bom ${pc(HIT.bom * k)}`,
    ['....####....', '...######...', '..########..', '..########..', '..########..', '..########..', '...######...', '....####....', '.....##.....', '...######...', '..##.##.##..', '..#..##..#..']),
  S('repair', 'PERBAIKAN KILAT', 'BIASA', 24, false, 0, '#5bff9b', (k) => `Semua mesin pulih ${Math.round(28 * k)}% HP`,
    ['....####....', '....####....', '....####....', '....####....', '############', '############', '############', '############', '....####....', '....####....', '....####....', '....####....']),
  S('tameng', 'TAMENG PLASMA', 'LANGKA', 26, false, 0, '#45e3ff', (k) => `Semua mesin dapet perisai ${Math.round(32 * k)}% HP`,
    ['.....##.....', '..########..', '.##########.', '.##......##.', '.##.####.##.', '.##.####.##.', '.##.####.##.', '..##.##.##..', '..##.##.##..', '...##..##...', '....####....', '.....##.....']),
  S('beku', 'BEKU TOTAL', 'LANGKA', 24, true, 240, '#9fefff', (k) => `Musuh di area beku ${(2.6 * k).toFixed(1)} detik terus jalannya lambat, kena ${pc(HIT.beku * k)}`,
    ['.....##.....', '.#...##...#.', '..#.####.#..', '...#.##.#...', '....####....', '############', '############', '....####....', '...#.##.#...', '..#.####.#..', '.#...##...#.', '.....##.....']),
  S('lubang', 'LUBANG HITAM', 'EPIK', 32, true, 250, '#c27dff', (k) => `Musuh kesedot ke tengah terus meledak, total ${pc(HIT.lubang * k)}`,
    ['...######...', '..#......#..', '.#..####..#.', '#..######..#', '#.###..###.#', '#.##....##.#', '#.##....##.#', '#.###..###.#', '#..######..#', '.#..####..#.', '..#......#..', '...######...']),
  S('amuk', 'AMUK MASSAL', 'EPIK', 30, false, 0, '#ff5a3a', (k) => `Damage semua mesin +28% selama ${(8 * k).toFixed(0)} detik, ULTI keisi 35`,
    ['.....#......', '....##......', '....###..#..', '...####.##..', '..#####.###.', '.##########.', '.###.######.', '###..###.###', '###...##.###', '.##......##.', '.###....###.', '...######...']),
  S('satelit', 'MERIAM SATELIT', 'LEGENDA', 40, true, 260, '#ff7b29', (k) => `Sinar raksasa nyapu area, ${pc(HIT.satelit * k)} tiap detik`,
    ['##...##...##', '###.####.###', '############', '###.####.###', '##...##...##', '.....##.....', '....####....', '....####....', '....####....', '...######...', '.##########.', '############']),
  S('meteor', 'HUJAN METEOR', 'MITOS', 50, true, 300, '#ff4d2a', (k) => `9 meteor raksasa, tiap meteor ${pc(HIT.meteor * k)}`,
    ['##..........', '.##.#.......', '..##.##.....', '.#.######...', '..########..', '...########.', '..####..####', '...##....###', '...##....###', '...####.###.', '....######..', '.....####...']),
].map((s) => [s.key, s]));

const ORBIT_ART = ['.....##.....', '....####....', '#...####...#', '##.######.##', '#...####...#', '.....##.....', '.....##.....', '.....##.....', '..#..##..#..', '...#.##.#...', '.....##.....', '############'];
export const SPELL_SLOTS = 3, SPELL_MAX = 5;
export const spellK = (lv = 1) => 1 + 0.18 * (lv - 1);             // strength per level
export const spellNeed = (lv) => [0, 2, 3, 5, 8][lv] || 0;         // spare copies for the next level
export const spellIcon = (key) => `<svg class="ic sp-ic" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${(key === 'orbit' ? ORBIT_ART : SPELLS[key].art).map((row, y) => [...row.matchAll(/#+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`).join('')).join('')}"/></svg>`;

export const SPELL_CHEST = { key: 'spell', title: 'PETI SPELL', cur: 'diamond', one: 30, ten: 270, pity: 40, odds: { BIASA: 50, LANGKA: 28, EPIK: 14, LEGENDA: 6.2, MITOS: 1.8 } };
const HIGH = ['LEGENDA', 'MITOS'], MID = ['EPIK', ...HIGH];
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
// n keys; every 10 hold an EPIK or better, and `pity` counts the draws since the last LEGENDA or better
export function drawSpells(n, pity = 0) {
  const got = [];
  for (let i = 0; i < n; i++) {
    let tiers = Object.keys(SPELL_CHEST.odds);
    if (n === 10 && i === 9 && !got.some((k) => MID.includes(SPELLS[k].tier))) tiers = MID;
    if (pity + 1 >= SPELL_CHEST.pity) tiers = HIGH;
    let x = rand() * tiers.reduce((a, t) => a + SPELL_CHEST.odds[t], 0), tier = tiers.at(-1);
    for (const t of tiers) { x -= SPELL_CHEST.odds[t]; if (x < 0) { tier = t; break; } }
    const pool = Object.values(SPELLS).filter((s) => s.tier === tier);
    got.push(pool[Math.floor(rand() * pool.length)].key);
    pity = HIGH.includes(tier) ? 0 : pity + 1;
  }
  return { got, pity };
}
