// KELAS KAPAL: the carrier grows from class 1 to 10. A class gives room in the garage, longer training away from the game and
// a better salary for the machine on the throne; never fighting power. One row per class; everything the player sees reads from here.
//   garasi = machines the garage holds, jam = hours training and salary go on while the game is closed, koin = coins an hour the leader earns (times its grade),
//   then what the step TO this class asks for: misi = campaign missions won, harga = coins, menit = building time; baru = what comes with it
const K = (garasi, jam, koin, misi, harga, menit, baru) => ({ garasi, jam, koin, misi, harga, menit, baru });
export const KAPAL = [null,
  K(8, 6, 10, 0, 0, 0, ''),
  K(10, 6, 14, 3, 300, 2, 'Badan lebih panjang, Gudang Amunisi, 2 mesin pendorong'),
  K(12, 7, 18, 6, 900, 10, 'Panggung kehormatan pertama, Radar Boss, Simulator'),
  K(14, 7, 24, 10, 2000, 30, 'Panggung lebih gede, Portal Infinite'),
  K(15, 8, 30, 15, 4500, 60, 'Landasan pacu, Pos Pertahanan, panggung emas'),
  K(17, 9, 38, 20, 9000, 180, 'Dek bawah sama 4 ruang garasi, mesinnya kelihatan parkir'),
  K(19, 10, 48, 26, 15000, 360, 'Garasi 6 ruang, menara lebih tinggi, arena latihan luar'),
  K(21, 12, 60, 32, 24000, 600, 'Garasi 7 ruang, panggung makin tinggi, arena latihan kedua'),
  K(23, 14, 75, 40, 36000, 960, 'Dek ketiga, garasi 2 lantai, panggung emas-merah'),
  K(25, 16, 90, 50, 50000, 1440, 'Panggung raja serba emas, 15 ruang garasi, arena latihan ketiga'),
];
export const KAPAL_MAX = KAPAL.length - 1;
export const ROMAWI = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const GRADES = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'SSS+', 'EX', 'EX+', 'GOD', 'SOVEREIGN'];
// a better leader earns more: F x1 ... SOVEREIGN x2.3; an EVENT machine counts as EX
export const gajiLeader = (lv, grade) => Math.round(KAPAL[lv].koin * (1 + 0.1 * Math.max(0, GRADES.indexOf(grade === 'EVENT' ? 'EX' : grade))));
export const lama = (menit) => (menit < 60 ? `${menit} MENIT` : `${menit / 60} JAM`);
export const sisa = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}J ${String(m).padStart(2, '0')}M` : `${m}:${String(s % 60).padStart(2, '0')}`; };
