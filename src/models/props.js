/* Properti adegan: silo peluncuran dan drone sasaran latih */
import { createMesh, MAT, ANIM } from '../lib/mesh.js';

const CONCRETE = [.23,.23,.22], DARK = [.05,.05,.05], YELLOW = [.85,.6,.05], STEEL = [.19,.2,.22];

/* permukaan tanah silo ada di y = 0 */
export function buildSilo() {
  const m = createMesh(71);
  m.part({ color: CONCRETE });
  m.lathe([[-.2,1.75],[.1,1.7],[.1,1.22],[-.05,1.18]], 40, 'y');
  m.part({ color: DARK });
  m.lathe([[-.05,1.18],[-3.6,1.12]], 40, 'y');
  m.part({ paint: p => Math.floor((Math.atan2(p[2], p[0]) + Math.PI) * 4) % 2 ? YELLOW : DARK });
  m.lathe([[.11,1.38],[.11,1.52]], 56, 'y');
  for (const s of [1, -1]) {
    const D = { anim: ANIM.DOOR, pivot: [s,0,0] };
    for (let i = 0; i < 10; i++) {
      const z = -.99 + i * .22, half = Math.sqrt(Math.max(.02, 1.15*1.15 - z*z));
      m.part({ color: i % 2 ? STEEL : [.25,.26,.28], mat: MAT.METAL, ...D });
      m.box([s * half / 2, .08, z], [half, .12, .215]);
    }
    m.part({ color: YELLOW, ...D });
    m.box([s * .06, .15, 0], [.09, .04, 2.05]);
  }
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 2.6, z = Math.sin(a) * 2.6;
    m.part({ color: STEEL, mat: MAT.METAL });
    m.cyl([x,0,z], [x,1.5,z], .05, .03, 8);
    m.part({ color: [1,.25,.1], mat: MAT.GLOW });
    m.sphere([x,1.56,z], .08, .08, .08, 8, 6);
  }
  return { ...m.finish(), scanAxis: [0,1,0], scanRange: [-4, 2], anchors: [] };
}

export function buildDrone() {
  const m = createMesh(83);
  const V = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(v => v.map(c => c * .9));
  const E = [[0,2],[0,3],[0,4],[0,5],[1,2],[1,3],[1,4],[1,5],[2,4],[4,3],[3,5],[5,2]];
  m.part({ color: [1,.25,.15], mat: MAT.GLOW });
  E.forEach(([a, b]) => m.cyl(V[a], V[b], .028, .028, 6, false));
  m.part({ color: STEEL, mat: MAT.METAL });
  m.sphere([0,0,0], .3, .3, .3, 16, 10);
  return { ...m.finish(), scanAxis: [-1,0,0], scanRange: [-1, 1], anchors: [] };
}
