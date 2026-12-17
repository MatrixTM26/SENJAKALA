/* Kapal selam rekaan "KS-12 Hiu" (bukan tiruan jenis nyata). Haluan ke arah +X. */
import { createMesh, MAT, ANIM } from '../lib/mesh.js';

const HULL = [.13,.15,.17], HULL2 = [.17,.2,.22], KEEL = [.12,.09,.09], DARK = [.02,.03,.04], BRONZE = [.38,.3,.18], METAL = [.3,.33,.35];

export const HATCHES = [-.35, -.75, -1.15, -1.55, -1.95];

export function buildSubmarine() {
  const m = createMesh(47);
  /* ubin peredam bunyi: selang-seling tipis menurut posisi */
  const tile = (c, p) => { const k = (Math.floor(p[0]*5) + Math.floor(Math.atan2(p[2], p[1])*6)) & 1 ? 1.07 : .93; return c.map(v => v*k); };
  const hull = p => tile(p[1] < -.22 ? KEEL : HULL, p);

  /* lambung tiga bagian */
  m.part({ paint: hull, exp: [-1.3,0,0] });
  m.lathe([[-4.3,.03],[-3.8,.24],[-2.9,.53],[-1.9,.71]], 36);
  m.part({ paint: hull });
  m.lathe([[-1.9,.71],[-1,.78],[0,.8],[1,.8],[1.8,.79]], 36);
  m.part({ paint: hull, exp: [1.3,0,0] });
  m.lathe([[1.8,.79],[2.9,.74],[3.6,.58],[4.05,.34],[4.2,.004]], 36);
  m.part({ color: DARK, exp: [1.3,0,0] });
  for (const [y, z] of [[.14,.2],[.14,-.2],[-.14,.2],[-.14,-.2]]) m.cyl([3.9,y,z], [4.13,y,z], .085, .085, 12);
  m.part({ color: [.05,.06,.07], mat: MAT.METAL, exp: [1.3,0,0] });
  for (const s of [1,-1]) for (let i = 0; i < 4; i++) m.box([2.0 + i*.28, .05, s*(.8 - i*.03)], [.07,.05,.03]);

  /* menara */
  const S = { exp: [0,1.5,0], group: 1 };
  m.part({ color: HULL2, ...S });
  const ring = (y, cx, l, w) => Array.from({ length: 26 }, (_, j) => {
    const t = j / 26 * Math.PI * 2, c = Math.cos(t);
    return [cx + l * c, y, w * Math.sin(t) * (1 - .25 * Math.max(0, -c))];
  });
  const rings = [ring(.7,.8,1.0,.27), ring(1.45,.83,.82,.22), ring(1.76,.85,.72,.18)];
  m.surface(rings);
  for (let j = 1; j < 25; j++) m.tri([rings[2][0], rings[2][j], rings[2][j+1]], null, [0,1,1]);
  m.part({ color: METAL, mat: MAT.METAL, ...S });
  m.cyl([1.05,1.75,0], [1.05,2.6,0], .032, .032, 8);
  m.cyl([1.05,2.6,0], [1.2,2.6,0], .05, .05, 8);
  m.cyl([.75,1.75,0], [.75,2.35,0], .045, .035, 8);
  m.cyl([.45,1.75,0], [.45,2.1,0], .08, .06, 8);
  m.part({ color: [.85,.85,.8], mat: MAT.GLOW, ...S });
  m.box([.2,1.79,0], [.09,.05,.09]);
  for (const s of [1,-1]) {
    m.part({ color: HULL, exp: [0,1.5,s*.8], group: 1 });
    m.plate([[1.2,1.25,s*.2],[.8,1.25,s*1.05],[.42,1.25,s*1.05],[.45,1.25,s*.2]], .05);
  }

  /* sirip buritan */
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2;
    const P = (x, r) => [x, Math.cos(a) * r, Math.sin(a) * r];
    m.part({ color: HULL2, exp: [-1.3, Math.cos(a)*1.0, Math.sin(a)*1.0], group: 3 });
    m.plate([P(-2.85,.45), P(-3.5,1.3), P(-3.95,1.3), P(-3.85,.2)], .07);
  }

  /* baling-baling */
  const P = { anim: ANIM.PROP, pivot: [-4.45,0,0], exp: [-2.5,0,0], group: 2 };
  m.part({ color: BRONZE, mat: MAT.METAL, ...P });
  m.lathe([[-4.7,.004],[-4.55,.11],[-4.28,.12]], 16);
  for (let k = 0; k < 7; k++) {
    const a = k / 7 * Math.PI * 2;
    const Q = (x, r, da) => [x, Math.cos(a+da) * r, Math.sin(a+da) * r];
    m.plate([Q(-4.38,.1,-.12), Q(-4.45,.72,.1), Q(-4.56,.7,.48), Q(-4.52,.1,.28)], .025);
  }

  /* palka peluncur */
  HATCHES.forEach(x => {
    m.part({ color: DARK, group: 4 });
    m.cyl([x,.74,0], [x,.806,0], .165, .165, 18);
    m.part({ color: HULL2, anim: ANIM.HATCH, pivot: [x-.18,.82,0], exp: [0,1.0,0], group: 4 });
    m.cyl([x,.812,0], [x,.855,0], .175, .175, 18);
  });
  m.part({ color: METAL, mat: MAT.METAL });
  m.box([-1.15,.8,.27], [2.1,.03,.05]); m.box([-1.15,.8,-.27], [2.1,.03,.05]);

  return {
    ...m.finish(),
    scanAxis: [-1, 0, 0], scanRange: [-4.3, 4.8],
    anchors: [
      { p: [.8,1.85,0], exp: [0,1.5,0], text: 'Menara dan periskop', group: 1 },
      { p: [-4.5,.6,0], exp: [-2.5,0,0], text: 'Baling-baling senyap', group: 2 },
      { p: [-3.7,-1.3,0], exp: [-1.3,-1.0,0], text: 'Sirip kemudi', group: 3 },
      { p: [-1.55,.9,0], exp: [0,1.0,0], text: 'Palka peluncur', group: 4 }
    ]
  };
}
