// v2.4 feed scrap icons: 12x12 pixel sprites, one per chapter (BAUT BEKAS ... KEPALA ROBOT).
// '.' = empty, 'k' = outline/dark crack; other letters come from each sprite's palette.
const ART = {
  baut: [{ l: '#d4d9dd', g: '#8a939b', r: '#9b4a22', o: '#cf7a3a' }, [
    '............', '...kkkkkk...', '..kllllggk..', '..klggggrk..', '..kgggrrok..', '...kkkkkk...',
    '....kllk....', '....kggk....', '....klrk....', '....kgok....', '....kllk....', '.....kk.....']],
  kabel: [{ r: '#c0392b', R: '#ff6a5a', c: '#e0a040', Y: '#ffd34a', W: '#ffffff' }, [
    '............', '.kkk........', 'kRrrk.......', 'kRrrk.......', '.kkrrk......', '...krrk.....',
    '....krrk....', '.....krrkk..', '......krcck.', '.......kcYc.', '........kYW.', '.........Y..']],
  sirkuit: [{ g: '#2f8a4a', G: '#1d5a30', y: '#e0c050', I: '#9fe6ff', W: '#ffffff' }, [
    '............', '.kkkkkkkkkk.', '.kggggggIWk.', '.kgyyyygIIk.', '.kgykkygggk.', '.kgykkyggyk.',
    '.kgyyyyggyk.', '.kggggggyyk.', '.kIgygygggk.', '.kWIgggggGk.', '.kkkkkkkkkk.', '..k.k..k.k..']],
  gir: [{ s: '#d9b36a', d: '#9a7438' }, [
    '....kkkk....', '.kk.kssk.kk.', '.kskssssksk.', '..kssddssk..', 'kksdkkkkdskk', 'kssdk..kdssk',
    'kssdk..kdssk', 'kksdkkkkdskk', '..kssddssk..', '.kskssssksk.', '.kk.kssk.kk.', '....kkkk....']],
  lensa: [{ m: '#6b7a86', r: '#e03a3a', d: '#8a1a1a', W: '#ffffff', R: '#ff9a7a' }, [
    '............', '....kkkk....', '..kkmmmmkk..', '.kmmkkkkmmk.', '.kmkrWRrkmk.', 'kmkrWRrrrkmk',
    'kmkrRrrrrkmk', '.kmkrrrdkmk.', '.kmmkkkkmmk.', '..kkmmmmkk..', '....kkkk....', '............']],
  piston: [{ l: '#d4d9dd', g: '#8a939b', b: '#3a6ea8', B: '#7ab0e0', d: '#22456e' }, [
    '....kkkk....', '...kllllk...', '...kggggk...', '...kllllk...', '...kggggk...', '..kkkkkkkk..',
    '..kbbbbbbk..', '..kbBbbbbk..', '..kbBbbbbk..', '..kbbbbbdk..', '..kkkkkkkk..', '...kddddk...']],
  chip: [{ d: '#221a33', m: '#ff3ad0', C: '#2ff5ff', W: '#ffffff', c: '#2ff5ff' }, [
    '..c.c..c.c..', '.kkkkkkkkkk.', 'ckddddddddkc', '.kdmmmmmmdk.', 'ckdmCCCCmdkc', '.kdmCWWCmdk.',
    '.kdmCWWCmdk.', 'ckdmCCCCmdkc', '.kdmmmmmmdk.', 'ckddddddddkc', '.kkkkkkkkkk.', '..m.m..m.m..']],
  magma: [{ y: '#ffe07a', W: '#ffffff', o: '#ff8a1a', R: '#d03a10', d: '#5a1008' }, [
    '....kkkk....', '..kkyyookk..', '.kyWyooooRk.', '.kyoookoork.', 'kyooookrooRk', 'koookrroooRk',
    'kookoooroRRk', 'koRkooooRRdk', '.kRRooookRk.', '.kdRRoRRRdk.', '..kkdRRdkk..', '....kkkk....']],
  isotop: [{ g: '#4ad84a', G: '#8aff5a', Y: '#eaff7a', W: '#c8ffd0', m: '#6b7a86', l: '#d4d9dd' }, [
    '....kkkk....', '....kllk....', '..kkkkkkkk..', '..kmmmmmmk..', '..kWgggggk..', '..kWgGGggk..',
    '..kgGYGggk..', '..kggGgggk..', '..kgggggGk..', '..kmmmmmmk..', '..kkkkkkkk..', '....kkkk....']],
  kepala: [{ R: '#ff3a3a', l: '#d4d9dd', g: '#8a939b', C: '#ff4a3a', W: '#ffd0c0', d: '#4a545c' }, [
    '......k.....', '.....kRk....', '......k.....', '..kkkkkkkk..', '.kllllllggk.', '.klkkkkkkgk.',
    '.klkCCCWkgk.', '.klkkkkkkgk.', '.klllgggggk.', '.kgkgkgkggk.', '..kkkkkkkk..', '...kddddk...']],
};
const cache = {};
// data URL of a feed icon, scaled up `s` times (CSS keeps it crisp with image-rendering: pixelated)
export function feedIcon(key, s = 4) {
  const id = `${key}@${s}`;
  if (cache[id]) return cache[id];
  const [pal, rows] = ART[key] || ART.baut;
  const c = document.createElement('canvas');
  c.width = c.height = 12 * s;
  const g = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    g.fillStyle = ch === 'k' ? '#14100c' : pal[ch] || '#ff00ff';
    g.fillRect(x * s, y * s, s, s);
  }));
  return (cache[id] = c.toDataURL());
}
