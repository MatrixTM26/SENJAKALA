/* Rudal rekaan "RD-4 Kilat" (bukan tiruan jenis nyata). Hidung ke arah +X. */
import { createMesh, MAT } from '../lib/mesh.js';

const BODY = [.58,.6,.6], MOTOR = [.42,.43,.43], DARK = [.07,.07,.08], BAND = [.27,.29,.3], DOME = [.3,.28,.26], METAL = [.36,.33,.3];

export function buildMissile() {
  const m = createMesh(31);
  const tube = (x0, x1, r, color, exp, group, mat = 0) => { m.part({ color, exp: [exp,0,0], group, mat }); m.cyl([x0,0,0], [x1,0,0], r, r, 28); };

  m.part({ color: DOME, exp: [1.9,0,0], group: 1 });
  m.lathe([[2.55,.3],[2.82,.265],[3.05,.19],[3.2,.1],[3.27,.004]], 28);
  tube(1.7, 2.55, .3, BODY, 1.1, 1);
  tube(1.72, 1.86, .308, BAND, 1.1, 1);
  tube(-.3, 1.7, .3, BODY, 0, 2);
  tube(.3, .46, .308, BAND, 0, 2);
  for (const x of [-.9, .95, 2.3]) tube(x, x + .03, .304, DARK, 0, 2);
  tube(1.5, 1.56, .308, DARK, 0, 2);
  tube(-2.5, -.3, .3, MOTOR, -1.2, 4);
  tube(-.62, -.48, .308, BAND, -1.2, 4);
  m.part({ color: METAL, mat: MAT.METAL, exp: [-2.2,0,0], group: 4 });
  m.cyl([-2.5,0,0], [-2.8,0,0], .22, .27, 20, false);
  m.part({ color: [1,.5,.15], mat: MAT.GLOW, exp: [-2.2,0,0], group: 4 });
  m.cyl([-2.54,0,0], [-2.57,0,0], .2, .2, 18);
  m.part({ color: DARK, group: 2 });
  m.box([.2,.31,0], [2.4,.04,.09]);
  m.part({ color: METAL, mat: MAT.METAL, group: 2 });
  for (const x of [-.2, .8]) m.box([x,.33,0], [.14,.06,.12]);

  /* sirip */
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    const P = (x, r, off = 0) => [x + off, Math.cos(a) * r, Math.sin(a) * r];
    const radial = d => [0, Math.cos(a) * d, Math.sin(a) * d];
    m.part({ color: DARK, exp: [1.1 + 0, radial(.9)[1], radial(.9)[2]], group: 3 });
    m.plate([P(1.98,.29), P(1.62,.72), P(1.42,.72), P(1.4,.29)], .035);
    m.part({ color: BODY, exp: [-1.2, radial(1.05)[1], radial(1.05)[2]], group: 3 });
    m.plate([P(-1.35,.29), P(-2.1,1.02), P(-2.5,1.02), P(-2.45,.29)], .045);
    m.part({ color: DARK, exp: [-1.2, radial(1.05)[1], radial(1.05)[2]], group: 3 });
    m.plate([P(-2.1,1.02), P(-2.2,1.12), P(-2.52,1.12), P(-2.5,1.02)], .055);
  }

  return {
    ...m.finish(),
    scanAxis: [-1, 0, 0], scanRange: [-3.3, 2.8],
    anchors: [
      { p: [3.05,.22,0], exp: [1.9,0,0], text: 'Pencari sasaran', group: 1 },
      { p: [.8,.34,0], exp: [0,0,0], text: 'Badan tengah', group: 2 },
      { p: [-2.3,.75,.75], exp: [-1.2,.74,.74], text: 'Sirip kendali', group: 3 },
      { p: [-1.4,-.3,0], exp: [-1.2,0,0], text: 'Motor roket', group: 4 }
    ]
  };
}
