// TITLE: one-time achievements shown next to a player's name. Rarer ones get stronger effects (see .tt in flair.css).
// server: given by the database (supabase/turnamen.sql, tn_titles); the rest is checked on the phone against the save.
export const TITLE_TIER = { BIASA: 1, LANGKA: 2, EPIK: 3, LEGENDA: 4, MITOS: 5, EVENT: 5 };
const SERVER = new Set(['duel1', 'beruntun', 'legenda', 'juara', 'bantu', 'kalah']);
const T = (key, name, tier, how, group) => ({ key, name, tier, how, group, server: SERVER.has(key) });
export const TITLES = [
  T('rakit1', 'MONTIR BARU', 'BIASA', 'Rakit mesin pertama', 'MESIN'),
  T('s', 'TANGAN EMAS', 'LANGKA', 'Pertama kali dapet mesin grade S', 'MESIN'),
  T('sss', 'PERAKIT GILA', 'EPIK', 'Pertama kali dapet mesin grade SSS', 'MESIN'),
  T('ex', 'PEMBANGKIT EX', 'LEGENDA', 'Pertama kali dapet mesin grade EX', 'MESIN'),
  T('exp', 'MELEWATI BATAS', 'LEGENDA', 'Pertama kali dapet mesin grade EX+', 'MESIN'),
  T('god', 'PENCIPTA DEWA', 'MITOS', 'Pertama kali dapet mesin grade GOD', 'MESIN'),
  T('leviathan', 'PENJINAK LEVIATHAN', 'EVENT', 'Pertama kali ngerakit LEVIATHAN', 'EVENT'),
  T('kraken', 'TUAN RUANG HAMPA', 'EVENT', 'Pertama kali ngerakit KRAKEN', 'EVENT'),
  T('garuda', 'PENUNGGANG GARUDA', 'EVENT', 'Pertama kali ngerakit GARUDA', 'EVENT'),
  T('monster', 'PAWANG MONSTER', 'MITOS', 'Punya ketiga mesin event', 'EVENT'),
  T('enam', 'PENGUASA ENAM MEDAN', 'EPIK', 'Punya mesin dari semua 6 kelas', 'KOLEKSI'),
  T('penuh', 'GARASI SULTAN', 'LANGKA', 'Garasi penuh 15 mesin', 'KOLEKSI'),
  T('tamat', 'PEMADAM GERHANA', 'EPIK', 'Tamatin semua misi cerita', 'PERANG'),
  T('gel30', 'NGGAK TIDUR', 'EPIK', 'Tembus gelombang 30 di Infinite', 'PERANG'),
  T('boss1', 'PEMBANTAI TITAN', 'LEGENDA', 'Peringkat 1 damage World Boss', 'PERANG'),
  T('duel1', 'PETARUNG ARENA', 'BIASA', 'Menang turnamen pertama kali', 'TURNAMEN'),
  T('beruntun', 'TAK TERSENTUH', 'EPIK', 'Menang turnamen 10 kali beruntun', 'TURNAMEN'),
  T('legenda', 'LEGENDA HIDUP', 'LEGENDA', 'Nyampe tier LEGENDA', 'TURNAMEN'),
  T('juara', 'RAJA ARENA', 'MITOS', 'Juara 1 turnamen. Dipegang sampai ada juara baru', 'TURNAMEN'),
  T('bantu', 'GURU BENGKEL', 'LANGKA', 'Jawab 20 pertanyaan di forum', 'KOMUNITAS'),
  T('kalah', 'KEPALA BATU', 'LANGKA', 'RAHASIA: kalah 10 kali beruntun tapi tetep main', 'KOMUNITAS'),
];
export const titleBy = (key) => TITLES.find((t) => t.key === key) || null;
export const titleHtml = (key) => { const t = titleBy(key); return t ? `<span class="tt tt-${t.tier.toLowerCase()}"><b>${t.name}</b></span>` : ''; };
