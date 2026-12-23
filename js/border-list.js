// The profile borders: name, colour and the squad power that opens them. No drawing here: the server reads this file too.
export const BORDERS = [
  { need: 0, name: 'TANPA BORDER', col: '#4a5f72', text: 'Kejar 5.000 power skuad buat border pertama.' },
  { need: 5000, name: 'PLAT KARAT', col: '#c07a4a', text: 'Besi bekas yang dibaut seadanya.' },
  { need: 10000, name: 'BAJA TEMPUR', col: '#9fc0d8', text: 'Baja bersih, garis bahaya, lampu siaga.' },
  { need: 15000, name: 'BARA MESIN', col: '#ff8a3a', text: 'Besinya retak, apinya bocor keluar.' },
  { need: 20000, name: 'SAYAP GUNTUR', col: '#ffe14a', text: 'Sepasang sayap dari petir yang nggak pernah padam.' },
  { need: 30000, name: 'RAHANG BESI', col: '#ff4d5a', text: 'Rahangnya buka tutup di sekeliling fotomu.' },
  { need: 50000, name: 'NAGA WAJA', col: '#5bff9b', text: 'Naga melilit bingkai, matanya ngikutin.' },
  { need: 80000, name: 'TENGKORAK API', col: '#b98aff', text: 'Tangan tulang mencengkeram, api arwah nyala.' },
  { need: 120000, name: 'IBLIS SERIBU MATA', col: '#ff2f4a', text: 'Bingkainya hidup, dan semuanya lagi ngeliatin.' },
  { need: 160000, name: 'KIAMAT', col: '#ff5cf0', text: 'Lubang hitam yang nelen bingkainya sendiri.' },
];
export const borderOf = (power) => BORDERS.reduce((a, b, i) => (power >= b.need ? i : a), 0);
