// QUEST: one story in six chapters, told while the player does what the game is about anyway, one task at a time.
// need: how much, now(c): how far (c = numbers app.js counts from the save), go: where the button leads. Old players find finished tasks ready to claim.
// LOGIN: a round of four weeks, one delivery a day (js/kiriman.js). A missed day costs nothing, the next login simply goes on.
const q = (who, text, task, need, now, go, prize) => ({ who, text, task, need, now, go, prize });
export const QUESTS = [
  { name: 'SINYAL DARI ATAS', list: [
    q('NARA', 'Komandan, radio tua di gudang nyala sendiri. Suaranya putus-putus, tapi dia nyebut nama bengkel kita. Gua butuh satu mesin buat ngejar sinyalnya.', 'Rakit 1 mesin', 1, (c) => c.units, 'gacha', { coin: 300 }),
    q('NARA', 'Sinyalnya lewat gerbang hangar, tapi drone Gerhana muter di situ. Aneh, mereka kayak lagi nyari benda yang sama.', 'Menang 2 misi KAMPANYE', 2, (c) => c.wins, 'misi', { coin: 400, diamond: 20 }),
    q('PAK DARMA', 'Mesin baru lahir itu belum kenal pilotnya. Ajak tempur dulu, baru dia nurut.', 'Punya mesin LV 5', 5, (c) => c.lv, 'koleksi', { diamond: 30 }),
    q('NARA', 'Kabel komando mereka nyambung ke antena yang ngarah ke langit. Putusin, biar kita denger sinyal aslinya.', 'Menang misi 1-5', 1, (c) => c.cleared('1-5'), 'misi', { diamond: 60, coin: 600 }),
  ] },
  { name: 'BENGKEL 01', list: [
    q('SINYAL', '"...ini Bengkel 01... kami masih di sini... jangan percaya bendera hitam..."', 'Punya 3 mesin', 3, (c) => c.units, 'gacha', { coin: 800 }),
    q('PAK DARMA', 'Bengkel 01? Itu kapal pertama. Dua belas tahun lalu dia naik dan nggak pernah turun. Gua dulu montir di sana.', 'Pasang 3 aksesoris di 1 mesin', 3, (c) => c.acc, 'koleksi', { diamond: 40 }),
    q('NARA', 'Sinyalnya dari menara di sebelah kapal kita. Menara itu bukan bangunan, Komandan. Itu bangkai kapal yang berdiri tegak.', 'Tembus lantai 5 EXPEDITION', 5, (c) => c.floor, 'expo', { diamond: 60 }),
    q('PAK DARMA', 'Pangkalan pantai itu nyimpen daftar kru lama. Kalau nama gua masih ada, berarti semuanya beneran terjadi.', 'Menang misi 2-5', 1, (c) => c.cleared('2-5'), 'misi', { diamond: 80, spin: ['S', 1] }),
  ] },
  { name: 'NAMA YANG DICORET', list: [
    q('NARA', 'Daftarnya ketemu. 40 nama, satu dicoret: kapten Bengkel 01. Nama panggilannya GERHANA.', 'Punya 3 kelas mesin berbeda', 3, (c) => c.classes, 'gacha', { coin: 1500 }),
    q('SINYAL', '"Dia nggak jahat waktu berangkat. Menaranya yang ngajak ngobrol."', 'Tembus lantai 10 EXPEDITION', 10, (c) => c.floor, 'expo', { diamond: 80 }),
    q('PAK DARMA', 'Gua pernah denger suara itu juga. Makanya gua turun duluan. Maaf baru cerita sekarang.', 'Capai gelombang 10 INFINITE', 10, (c) => c.wave, 'infinite', { diamond: 60 }),
    q('NARA', 'Benteng orbit itu titik terdekat ke puncak menara. Rebut, biar kita bisa lihat siapa yang duduk di atas.', 'Menang misi 3-5', 1, (c) => c.cleared('3-5'), 'misi', { diamond: 100, spin: ['SS', 1] }),
  ] },
  { name: 'SUARA MENARA', list: [
    q('MENARA', '"Kalian merakit. Aku juga. Bawa yang terbaik, akan kutukar dengan jawaban."', 'Punya mesin grade SS ke atas', 7, (c) => c.grade, 'gacha', { diamond: 80 }),
    q('NARA', 'Dia jawab radio kita, Komandan. Dia tahu isi garasi kita. Kita perlu senjata yang dia belum pernah lihat.', 'Punya 4 jurus', 4, (c) => c.spells, 'toko', { diamond: 80 }),
    q('PAK DARMA', 'Sendirian kita bakal diajak ngobrol sampai lupa pulang. Cari temen yang bisa narik kita balik.', 'Gabung ke 1 clan', 1, (c) => c.clan, 'clan', { coin: 2000 }),
    q('SINYAL', '"Lantai dua puluh lima. Pintu besi. Kami nulis sesuatu di situ sebelum lupa nama kami."', 'Tembus lantai 25 EXPEDITION', 25, (c) => c.floor, 'expo', { diamond: 150 }),
  ] },
  { name: 'PINTU LANTAI 25', list: [
    q('NARA', 'Tulisannya: "Mesin yang kalian rakit itu kru kami." Komandan... part yang kita putar tiap hari itu dari mana?', 'Naikin 1 mesin 2 rank', 2, (c) => c.rank, 'koleksi', { coin: 3000 }),
    q('PAK DARMA', 'Pantes mesinnya nurut. Mereka inget caranya jadi manusia. Rawat baik-baik, mereka lagi jalan pulang.', 'Capai gelombang 20 INFINITE', 20, (c) => c.wave, 'infinite', { diamond: 120 }),
    q('GERHANA', '"Jadi kalian sudah baca pintunya. Bagus. Sekarang coba lawan rasa kasihan kalian."', 'Menang misi 6-5', 1, (c) => c.cleared('6-5'), 'misi', { diamond: 150 }),
    q('NARA', 'Gua matiin radionya semalam. Pagi ini nyala lagi. Yang ngomong suara gua sendiri.', 'Power skuad 15.000', 15000, (c) => c.power, 'koleksi', { diamond: 120, spin: ['SSS', 1] }),
  ] },
  { name: 'PULANG', list: [
    q('GERHANA', '"Aku naik buat nyelametin 40 orang. Menara minta satu yang tinggal. Aku yang tinggal."', 'Punya mesin grade SSS+ ke atas', 9, (c) => c.grade, 'gacha', { diamond: 150 }),
    q('PAK DARMA', 'Dua belas tahun gua benci dia. Ternyata dia yang nahan pintunya dari dalam. Ayo jemput.', 'Tembus lantai 50 EXPEDITION', 50, (c) => c.floor, 'expo', { diamond: 200 }),
    q('MENARA', '"Kalian boleh membawa mereka. Tapi harus ada yang menjagaku. Siapa namamu, Komandan?"', 'Punya 2 aksesoris CELESTIAL', 2, (c) => c.relik, 'expo', { diamond: 200 }),
    q('NARA', 'Takhtanya kosong, Komandan. Radionya diem. Terus dari hangar... mesin-mesin kita nyalain lampunya satu-satu. Mereka udah pulang.', 'Menang misi 10-5', 1, (c) => c.cleared('10-5'), 'misi', { diamond: 300, spin: ['EX', 1] }),
  ] },
];
export const STEPS = QUESTS.flatMap((ch, i) => ch.list.map((s, k) => ({ ...s, ch: i, k })));

export const LOGIN = [
  { coin: 500 }, { diamond: 30 }, { energy: 40 }, { coin: 1500 }, { diamond: 60 }, { item: 1 }, { diamond: 100, spin: ['S', 1] },
  { coin: 800 }, { diamond: 40 }, { paint: 1 }, { coin: 2000 }, { diamond: 60 }, { item: 1 }, { diamond: 120, spin: ['SS', 1] },
  { coin: 1000 }, { diamond: 50 }, { energy: 60 }, { coin: 2500 }, { diamond: 80 }, { item: 1 }, { diamond: 150, spin: ['SSS', 1] },
  { coin: 1200 }, { diamond: 60 }, { paint: 1 }, { coin: 3000 }, { diamond: 100 }, { item: 1 }, { diamond: 200, spin: ['EX', 1] },
];
