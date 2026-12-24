// OPERASI: the helper drone (DRONE module and the CARRIER ult): four arms, spinning rotors, a gun under the belly.
export function drone(g, x, y, z = 1, look = 0, t = 0) {
  const R = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(a, b, w, h); }, P = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b)); g.fill(); };
  g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(z, z);
  const rotor = (a, b) => { R(a - 3, b - 4, 6, 7, '#0a0c12'); R(a - 2, b - 3, 4, 5, '#dfe8f0'); g.globalAlpha = 0.35; g.fillStyle = '#9ff0ff'; g.beginPath(); g.ellipse(a, b - 5, 9, 2.5, 0, 0, 7); g.fill(); g.globalAlpha = 1; const w = Math.abs(Math.cos(t * 40 + a)) * 8 + 1; R(a - w, b - 5.5, w * 2, 1.5, '#ffffff'); };
  for (const s of [-1, 1]) { P('#0a0c12', [s * 4, -5], [s * 14, -11], [s * 15, -7], [s * 5, 1]); P('#6a7a90', [s * 5, -4], [s * 13, -9], [s * 13, -8], [s * 5, -1]); rotor(s * 14, -10); }
  P('#0a0c12', [-9, -6], [9, -6], [13, 1], [7, 9], [-7, 9], [-13, 1]); P('#d3dde8', [-7, -4], [7, -4], [11, 1], [-11, 1]); P('#7c8da3', [-11, 1], [11, 1], [6, 7], [-6, 7]); R(-9, -1, 4, 2, '#ff8a2a'); R(5, -1, 4, 2, '#ff8a2a'); R(-2, 8, 4, 6, '#0a0c12'); R(-1 + look * 0.5, 9, 2, 5, '#ffb03a');
  g.fillStyle = '#0a0c12'; g.beginPath(); g.arc(look, 2, 4.6, 0, 7); g.fill(); g.fillStyle = '#6fe6ff'; g.beginPath(); g.arc(look, 2, 3.2, 0, 7); g.fill(); R(look - 1, 0, 2, 2, '#ffffff'); for (const s of [-1, 1]) { P('#0a0c12', [s * 5, 3], [s * 17, 2], [s * 18, 5], [s * 6, 7]); P('#8b9bb0', [s * 6, 4], [s * 16, 3], [s * 16, 4], [s * 6, 6]); rotor(s * 17, 4); }
  g.restore();
}
