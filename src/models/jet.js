/* Jet tempur rekaan "AL-7 Alap-alap". Hidung ke arah +X. */
import { createMesh, MAT, ANIM } from '../lib/mesh.js';

const HULL = [.30,.35,.41], HULL2 = [.19,.23,.28], DARK = [.04,.05,.06], METAL = [.34,.31,.29], RED = [.7,.1,.07], WHITE = [.78,.8,.83];

/* posisi awal rudal sayap: [nomor urut, z] */
export const STORES = [[0, 1.65], [1, 2.4]];

export function buildJet() {
  const m = createMesh(11);

  /* badan */
  m.part({ color: HULL, group: 0 });
  m.loft([[-3.3,.68,.2],[-2.9,.82,.24],[-2,.95,.28],[-.8,.98,.31],[.4,.82,.34],[1.3,.52,.36,.03],[2.1,.36,.32,.05]], 28, 2.6);
  m.part({ color: HULL2, exp: [1.5,0,0] });
  m.loft([[2.1,.36,.32,.05],[2.9,.24,.22,.04],[3.5,.12,.11,.03],[3.98,.012,.012,.02]], 28, 2.4);
  m.part({ color: METAL, mat: MAT.METAL, exp: [2.1,0,0] });
  m.cyl([3.9,.02,0], [4.45,.02,0], .022, .006, 6);

  /* kanopi dan punggung */
  m.part({ color: [.85,.5,.12], mat: MAT.GLASS, exp: [0,1.35,0], group: 1 });
  m.sphere([1.5,.3,0], .92, .34, .25, 22, 8, 0);
  m.part({ color: HULL, exp: [0,.7,0] });
  m.loft([[-1.8,.07,.05,.27],[-.4,.24,.15,.31],[.72,.22,.17,.33]], 14);

  for (const s of [1, -1]) {
    /* saluran udara */
    m.part({ color: HULL2, exp: [0,-.75,s*.8] });
    m.loft([[-1.1,.3,.2,-.12,s*.62],[.3,.29,.25,-.17,s*.66],[1.25,.21,.21,-.16,s*.63]], 16, 4);
    m.part({ color: DARK, exp: [0,-.75,s*.8] });
    m.box([1.26,-.16,s*.63], [.02,.32,.32]);

    /* sayap */
    const W = { exp: [0,0,s*1.7], group: 2 };
    m.part({ color: HULL, ...W });
    m.plate([[1.05,0,s*.75],[-1.35,-.02,s*3.35],[-2.05,-.02,s*3.35],[-1.95,0,s*.8]], .09);
    m.part({ color: HULL2, ...W });
    m.plate([[1.06,0,s*.76],[-1.34,-.02,s*3.36],[-1.5,-.02,s*3.36],[.8,0,s*.76]], .11);
    m.plate([[-1.55,0,s*1.0],[-1.72,-.02,s*2.6],[-2.02,-.02,s*2.6],[-1.93,0,s*1.0]], .11);
    m.part({ color: RED, ...W });
    m.plate([[-.85,.056,s*1.65],[-1.4,.056,s*2.1],[-1.4,.056,s*1.25]], .012);
    m.part({ color: WHITE, ...W });
    m.cyl([-2.3,-.02,s*3.4], [-.95,-.02,s*3.4], .065, .065, 8);
    m.cyl([-.95,-.02,s*3.4], [-.6,-.02,s*3.4], .065, .004, 8);

    /* ekor datar */
    m.part({ color: HULL2, exp: [-.9,0,s*1.15], group: 4 });
    m.plate([[-2.35,-.03,s*.78],[-3.35,-.03,s*1.95],[-3.82,-.03,s*1.95],[-3.38,-.03,s*.72]], .07);

    /* sirip tegak miring */
    const t = (x, y) => [x, y, s * (.52 + (y - .2) * .34)];
    m.part({ color: HULL, exp: [-.5,1.25,s*.55], group: 4 });
    m.plate([t(-1.6,.2), t(-2.72,1.42), t(-3.3,1.42), t(-3.15,.2)], .07);
    m.part({ color: RED, exp: [-.5,1.25,s*.55], group: 4 });
    m.plate([t(-2.72,1.42), t(-2.88,1.6), t(-3.34,1.6), t(-3.3,1.42)], .085);

    /* mesin */
    const E = { exp: [-1.6,0,s*.25], group: 3 };
    m.part({ color: HULL2, ...E });
    m.cyl([-2.8,0,s*.36], [-3.36,0,s*.36], .31, .3, 18);
    m.part({ color: METAL, mat: MAT.METAL, ...E });
    m.cyl([-3.36,0,s*.36], [-3.76,0,s*.36], .29, .215, 14, false);
    m.part({ color: [1,.45,.12], mat: MAT.GLOW, ...E });
    m.cyl([-3.4,0,s*.36], [-3.44,0,s*.36], .21, .21, 16);

    /* gantungan dan rudal */
    STORES.forEach(([k, z]) => {
      m.part({ color: DARK, exp: [0,-.55,s*z*.5] });
      m.box([-.95,-.11,s*z], [.6,.14,.05]);
      const P = { anim: ANIM.STORE, pivot: [k, s, 0], exp: [0,-1.1,s*z*.5] };
      m.part({ color: WHITE, ...P });
      m.cyl([-1.55,-.24,s*z], [-.3,-.24,s*z], .072, .072, 10);
      m.part({ color: DARK, ...P });
      m.cyl([-.3,-.24,s*z], [-.02,-.24,s*z], .072, .004, 10);
      m.plate([[-1.55,-.24,s*z-.2],[-1.55,-.24,s*z+.2],[-1.25,-.24,s*z+.07],[-1.25,-.24,s*z-.07]], .015);
      m.plate([[-1.55,-.44,s*z],[-1.55,-.04,s*z],[-1.25,-.17,s*z],[-1.25,-.31,s*z]], .015);
    });
  }

  return {
    ...m.finish(),
    scanAxis: [-1, 0, 0], scanRange: [-4.5, 4.0],
    anchors: [
      { p: [1.5,.66,0], exp: [0,1.35,0], text: 'Kanopi', group: 1 },
      { p: [-1.3,.05,-2.4], exp: [0,0,-1.7], text: 'Sayap delta', group: 2 },
      { p: [-3.6,.2,.36], exp: [-1.6,0,.25], text: 'Mesin kembar', group: 3 },
      { p: [-3.0,1.55,.95], exp: [-.5,1.25,.55], text: 'Sirip ekor', group: 4 }
    ]
  };
}
