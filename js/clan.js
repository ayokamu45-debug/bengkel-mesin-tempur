// CLAN: the four clans, the 12 lands of the weekly war, and the pictures and HTML of the CLAN screen (the rules live in supabase/clan.sql).
export const CLANS = {
  ember: { name: 'EMBER FORGE', col: '#ff7a1a', motto: 'Bengkel senjata kaliber penghancur.', lore: 'Ditempa di tungku meriam berat. Buat Ember Forge, masalah apa pun beres pakai api yang lebih gede.' },
  valkyrie: { name: 'VALKYRIE', col: '#3cc4ff', motto: 'Armada serbu cepat, bidikan presisi.', lore: 'Lahir dari armada serbu cepat. Musuh Valkyrie jarang sempat lihat siapa yang nembak.' },
  void: { name: 'VOID', col: '#b26bff', motto: 'Reaktor gelap penembus perisai.', lore: 'Dirakit dari teknologi reaktor gelap. Void nggak ngejar musuhnya, mereka nunggu musuhnya kesedot.' },
  nexus: { name: 'NEXUS', col: '#9fb3c8', motto: 'Koalisi benteng baja paling tebal.', lore: 'Koalisi pusat benteng baja. Selama satu pos Nexus masih nyala, garisnya belum jebol.' },
};
export const KEYS = Object.keys(CLANS);
// at: middle on the 480 x 270 map; give: percent (energy: points, feed: pieces) for the clan that held it at the end of last week
export const LANDS = [null,
  { name: 'TAMBANG KRISTAL', at: [65, 50], give: { coin: 10 }, say: 'Koin misi +10%' },
  { name: 'MENARA RADAR', at: [163, 66], give: { expoExp: 10 }, say: 'EXP Expedition +10%' },
  { name: 'REAKTOR KUNO', at: [277, 54], give: { energy: 5 }, say: 'Energi maksimal +5' },
  { name: 'LABORATORIUM', at: [404, 57], give: { exp: 10 }, say: 'EXP misi +10%' },
  { name: 'SARANG MONSTER', at: [85, 131], give: { feed: 1 }, say: 'Pakan +1 tiap menang misi' },
  { name: 'BENTENG PUSAT', at: [205, 143], give: { coin: 5, exp: 5 }, say: 'Koin dan EXP misi +5%' },
  { name: 'AKADEMI PILOT', at: [325, 127], give: { exp: 5 }, say: 'EXP misi +5%' },
  { name: 'PABRIK BAJA', at: [420, 142], give: { expoCoin: 10 }, say: 'Koin Expedition +10%' },
  { name: 'PELABUHAN', at: [82, 210], give: { coin: 5 }, say: 'Koin misi +5%' },
  { name: 'ARENA LAMA', at: [178, 222], give: { eventCoin: 10 }, say: 'Koin Event Boss +10%' },
  { name: 'PASAR GELAP', at: [285, 200], give: { infCoin: 10 }, say: 'Koin Infinite +10%' },
  { name: 'GURUN RONGSOK', at: [408, 214], give: { expoCoin: 5, expoExp: 5 }, say: 'Koin dan EXP Expedition +5%' }];
export const PRIZE = [0, 80, 40, 20, 10], NEED = 50, DAY_MAX = 100;
const DIR = new URL('../assets/clan/', import.meta.url).href, V = '?v=1';
export const art = (n) => `${DIR}${n}.png${V}`;
// the war week starts on Sunday 21:00 WIB; same name as in the server: the Monday after it
export const warWeek = (now = Date.now()) => { const d = Math.floor((now + 10 * 36e5) / 864e5); return new Date((d - (d + 3) % 7) * 864e5).toISOString().slice(0, 10); };
export const bonusOf = (lands, what) => (lands || []).reduce((a, l) => a + (LANDS[l]?.give[what] || 0), 0);
const today = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
export const isJuara = (p) => !!(p?.clan && p.juara && p.juara >= today());
// little emblem next to a name; a champion's one shines
export const clanMark = (p) => (CLANS[p?.clan] ? `<img class="cl-mk ${isJuara(p) ? 'win' : ''}" src="${art(`${p.clan}-s`)}" alt="${CLANS[p.clan].name}" title="${CLANS[p.clan].name}${isJuara(p) ? ' · JUARA MINGGU LALU' : ''}">` : '');
export const wreath = (p) => (isJuara(p) ? `<img class="cl-wr" src="${art(`juara-${p.clan}`)}" alt="JUARA">` : '');

// ---- the map ----
const MW = 480, MH = 270, rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
let base = null;
const img = async (n) => { const i = new Image(); i.src = art(n); await i.decode(); const c = document.createElement('canvas'); c.width = MW; c.height = MH; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, MW, MH); };
export async function loadMap() {
  if (base) return base;
  const [pic, id] = await Promise.all([img('peta'), img('wilayah')]), reg = new Uint8Array(MW * MH);
  for (let i = 0; i < reg.length; i++) reg[i] = Math.round(id.data[i * 4] / 20);
  return (base = { pic, reg });
}
export const landAt = (x, y) => base?.reg[Math.min(MH - 1, Math.max(0, Math.floor(y * MH))) * MW + Math.min(MW - 1, Math.max(0, Math.floor(x * MW)))] || 0;
// who would take the land at 21:00
export function leader(l) { let k = l.clan, n = l.score[l.clan] || 0; for (const c of [...KEYS].sort()) if ((l.score[c] || 0) > n) { k = c; n = l.score[c]; } return k; }
// lands coloured by owner; stripes = somebody else is ahead there today
export function paintMap(cv, lands, sel) {
  const { pic, reg } = base, g = cv.getContext('2d'), out = g.createImageData(MW, MH), o = out.data, p = pic.data, own = [], att = [];
  cv.width = MW; cv.height = MH;
  for (const l of lands) { const w = leader(l); own[l.land] = rgb(CLANS[l.clan].col); if (w !== l.clan) att[l.land] = rgb(CLANS[w].col); }
  const who = lands.reduce((a, l) => { a[l.land] = l.clan; return a; }, []);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const i = y * MW + x, r = reg[i], q = i * 4; o[q + 3] = 255;
    if (!r) { o[q] = p[q]; o[q + 1] = p[q + 1]; o[q + 2] = p[q + 2]; continue; }
    const c = att[r] && (x + y) % 14 < 5 ? att[r] : own[r], lum = (p[q] * 0.3 + p[q + 1] * 0.59 + p[q + 2] * 0.11) / 255, on = r === sel, k = on ? 0.62 : 0.5;
    let near = 9, same = true; // steps to the next land, up to 3
    for (let d = 1; d <= 3 && near === 9; d++) for (const [dx, dy] of [[d, 0], [-d, 0], [0, d], [0, -d]]) { const xx = x + dx, yy = y + dy, n = xx < 0 || yy < 0 || xx >= MW || yy >= MH ? 0 : reg[yy * MW + xx]; if (n !== r) { near = d; if (who[n] !== who[r]) same = false; } }
    for (let j = 0; j < 3; j++) {
      let v = p[q + j] * (1 - k) + c[j] * (0.22 + lum * 1.35) * k + (on ? 16 : 0);
      if (near === 1) v = on ? 255 : 8; else if (on && near <= 3) v = 235; else if (!same && near <= 3) v = own[r][j] * (near === 2 ? 1.05 : 0.8);
      o[q + j] = Math.min(255, v);
    }
  }
  g.putImageData(out, 0, 0);
}
