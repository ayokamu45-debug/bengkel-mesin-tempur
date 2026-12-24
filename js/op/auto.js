// OPERASI: AUTO. Plays like an average player: keeps its distance, dodges some bullets, uses skills when they are ready and walks to the next room.
import { RW, RH } from './sim.js?v=1';
import { solids } from './teka.js?v=1';
// next step on the way to (x, y) around pillars, crates and barrels: a small flood over cells of 20 px
const C = 20, NX = RW / C, NY = RH / C;
function way(r, P, x, y) {
  const wall = [...r.walls, ...(r.q ? solids(r.q) : []), ...r.bar.filter((b) => !b.dead).map((b) => [b.x - 10, b.y - 10, 20, 20])], cell = (a, b) => Math.max(0, Math.min(NX - 1, Math.floor(a / C))) + Math.max(0, Math.min(NY - 1, Math.floor(b / C))) * NX, start = cell(P.x, P.y), from = new Int32Array(NX * NY).fill(-1), todo = [cell(x, y)]; from[todo[0]] = todo[0];
  const block = (i) => { const a = (i % NX + 0.5) * C, b = (Math.floor(i / NX) + 0.5) * C, p = 17; return wall.some(([q, w, e, h]) => a > q - p && a < q + e + p && b > w - p && b < w + h + p); };
  for (let n = 0; n < todo.length && from[start] < 0; n++) { const i = todo[n], a = i % NX; for (const j of [a ? i - 1 : -1, a < NX - 1 ? i + 1 : -1, i - NX, i + NX]) if (j >= 0 && j < NX * NY && from[j] < 0 && (j === start || !block(j))) { from[j] = i; todo.push(j); } }
  if (from[start] < 0) return [x, y]; let i = from[start]; if (i === cell(x, y)) return [x, y]; i = from[i]; return [(i % NX + 0.5) * C, (Math.floor(i / NX) + 0.5) * C];
}
export function createAuto(rnd = Math.random, skill = 0.2) {
  let goal = null, stuck = 0, visited = new Set(), last = null, think = 0;
  return (S) => {
    const r = S.rooms[S.at], P = S.P, I = { x: 0, y: 0, aim: null, fire: false, dash: false, sk: null, ult: false, sp: null, swap: null, hack: true }, to = (x, y) => { const d = Math.hypot(x - P.x, y - P.y) || 1; I.x += (x - P.x) / d; I.y += (y - P.y) / d; return d; };
    visited.add(S.at); if (r.q && !r.clear) return I;
    if (r.foes.length) {
      const f = P.lock || r.foes[0], d = Math.hypot(f.x - P.x, f.y - P.y), g = P.arm, want = g.melee ? f.r + 45 : g.near ? 110 : g.reach ? 200 : 230, a = Math.atan2(f.y - P.y, f.x - P.x), s = Math.sin(S.t * 0.7) > 0 ? 1 : -1, m = d > want + 20 ? a + s * 0.5 : d < want - 40 ? a + Math.PI - s * 0.6 : a + s * 1.5;
      I.fire = !!P.lock && (!g.melee || d < g.melee + f.r + 20); I.x = Math.cos(m); I.y = Math.sin(m);
      if (rnd() < skill) for (const q of r.shots) if (q.foe) { const X = q.lob ? q.X : q.x, Y = q.lob ? q.Y : q.y; if (Math.hypot(X - P.x, Y - P.y) < (q.lob ? 80 : 70)) { const b = q.lob ? Math.atan2(P.y - Y, P.x - X) : q.a + 1.57; I.x = Math.cos(b); I.y = Math.sin(b); I.dash = rnd() < 0.5; break; } }
      for (const w of r.pulse) if (Math.abs(Math.hypot(P.x - w.x, P.y - w.y) - w.R) < 34 && rnd() < skill * 2) I.dash = true;
      I.ult = P.en >= 100; if (--think <= 0) { think = 12 + rnd() * 16; const heal = (q) => /PERBAIKAN|REGEN|BENGKEL|PERAWAT/.test(q.name), k = P.sk.findIndex((q) => q.cd <= 0 && (!heal(q) || P.hp < P.max * 0.6)); if (k >= 0 && d < 300) I.sk = k; else { const j = S.spells.findIndex((q) => q.cd <= 0 && (q.key !== 'repair' || S.hpK() < 0.7)); if (j >= 0 && r.foes.length > 1) I.sp = j; } }
      if (S.swapCd <= 0 && P.hp < P.max * 0.35) { const o = S.team.filter((q) => !q.dead && q !== P && q.hp > q.max * 0.5).sort((p, q) => q.hp / q.max - p.hp / p.max)[0]; if (o) I.swap = o.i; }
    } else {
      if (r.kind === 'bengkel' && !r.items[0].open) { const p = r.plates.find((q) => q.n === r.step); to(p.x, p.y); if (r.plates.some((q) => q !== p && !q.on && Math.hypot(q.x - P.x, q.y - P.y) < 60)) I.y -= 1.2; }
      else if (r.kind === 'bengkel' && !r.items[1].used) to(190, 190);
      else if (Object.keys(r.doors).length) {
        const far = (i) => { const seen = new Set([S.at, i]); let todo = [i], n = 0; while (todo.length) { n++; const nx = []; for (const j of todo) { if (!visited.has(j) && (j !== S.goalAt || S.rooms.every((q) => q.i === S.goalAt || visited.has(q.i)))) return n; for (const z of Object.values(S.rooms[j].doors)) if (!seen.has(z)) { seen.add(z); nx.push(z); } } todo = nx; } return 99; };
        const k = Object.entries(r.doors).sort((a, b) => far(a[1]) - far(b[1]))[0][0], D = { e: [RW - 20, RH / 2, 90, 0], w: [20, RH / 2, -90, 0], n: [RW / 2, 20, 0, -90], s: [RW / 2, RH - 20, 0, 90] }[k];
        if (Math.hypot(D[0] - P.x, D[1] - P.y) < 26) to(P.x + D[2], P.y + D[3]); else to(...(P.fly && !r.q ? D : way(r, P, D[0], D[1])));
      }
    }
    if (last && Math.hypot(I.x, I.y) > 0.2 && Math.hypot(P.x - last[0], P.y - last[1]) < 0.5) stuck++; else stuck = Math.max(0, stuck - 1); last = [P.x, P.y];
    if (stuck > 20) { const a = rnd() * 6.28; goal = [Math.cos(a), Math.sin(a), 40]; stuck = 0; } if (goal && goal[2]-- > 0) { I.x = goal[0]; I.y = goal[1]; } return I;
  };
}
