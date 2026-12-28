// The pixel parts of MECHA (tools/build_mecha_pixel.py), added to the drawing of mecha_art.js. The tournament page never loads this: a machine enters the
// arena with standIn() parts (parts_pixel.js).
import { ART } from './mecha_art_data.js';
import { loadSheets } from './mecha_art.js?v=16';
import { PIX } from './mecha_pix_data.js?v=1';
import { artId } from './parts_pixel.js?v=2';

const [SHEETS, ZONES] = await loadSheets('mecha/pixel', 'pix', ART.sizes, 1);
if (SHEETS.length && SHEETS.every(Boolean)) {
  for (const k of ['joint', 'shield']) for (const [n, v] of Object.entries(PIX[k])) ART[k][artId(n)] = v;
  PIX.parts.forEach((slots, s) => { for (const [slot, table] of Object.entries(slots)) for (const [n, cells] of Object.entries(table)) ART.parts[s][slot][artId(n)] = cells.map((q) => Object.assign(q, { sheet: SHEETS[s], zone: ZONES[s] })); });
}
