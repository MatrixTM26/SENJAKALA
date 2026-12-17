/* Jet tempur berbentuk keluarga Flanker (Su-37). Hidung ke arah +X.
   Dibangun prosedural dari siluet yang tampak jelas di foto publik: tanpa data teknis, tanpa tanda kebangsaan.
   Angka di bawah ditulis dalam meter, lalu diskalakan oleh K. */
import { createMesh, scaled, MAT, ANIM } from '../lib/mesh.js';

export const K = .4;
const UP = [.29,.33,.37], LOW = [.39,.43,.47], PANEL = [.25,.28,.33], DARK = [.035,.04,.05], METAL = [.3,.28,.27], DOME = [.3,.3,.3], MSL = [.78,.8,.82];

/* rudal sayap: [urutan, z] dan titik ekor rudal saat masih di gantungan (dipakai adegan untuk semburan api) */
export const STORES = [[0, 3.8*K], [1, 5.3*K]];
export const STORE_TAIL = [-3.8*K, -.42*K];
/* titik semburan mesin dan ujung sayap, untuk emitor di adegan */
export const NOZZLE = [-9.5*K, 0, 1.3*K];
export const WINGTIP = [-4.5*K, 0, 7.4*K];

export function buildJet() {
  const m = scaled(createMesh(11), K);
  const top = c => c[1] > .1*K ? UP : LOW;          /* warna atas lebih gelap, bawah lebih terang */
  const wing = c => c[1] > 0 ? UP : LOW;

  /* badan tengah dan hidung */
  m.part({ color: DOME, exp: [1.6,0,0], group: 0 });
  m.loft([[9.8,.012,.012,-.14],[9.3,.14,.12,-.13],[8.5,.33,.27,-.11],[7.4,.5,.41,-.08]], 28, 2.2);
  m.part({ paint: top, group: 0 });
  m.loft([[7.4,.5,.41,-.08],[6.2,.7,.5,-.02],[4.8,.98,.6,.06],[3.0,1.35,.68,.12],[1,1.68,.72,.14],[-1.5,1.78,.7,.14],
    [-4,1.7,.64,.12],[-6.2,1.3,.55,.1],[-8,.62,.42,.1],[-9.3,.28,.24,.1],[-10.5,.1,.1,.1],[-10.9,.015,.015,.1]], 32, 2.4);
  /* punggung di belakang kanopi */
  m.part({ paint: top, exp: [0,.5,0], group: 0 });
  m.loft([[3.0,.05,.04,.64],[1.6,.5,.2,.76],[-1.0,.9,.24,.76],[-4.0,.86,.2,.62],[-7,.5,.12,.5]], 20, 2.4);
  m.part({ color: PANEL, exp: [0,.7,0] });
  m.box([-2.6,1.0,0], [1.9,.05,1.2]);
  m.part({ color: METAL, mat: MAT.METAL, exp: [2,0,0] });
  m.cyl([9.8,-.14,0], [11.1,-.14,0], .035, .01, 6);
  m.part({ color: [.2,.24,.26], mat: MAT.GLASS, exp: [1.2,.5,0] });
  m.sphere([7.1,.46,0], .17, .17, .17, 14, 7, -.2);

  /* kanopi */
  m.part({ color: [.12,.17,.2], mat: MAT.GLASS, exp: [0,1.35,0], group: 1 });
  m.sphere([4.75,.4,0], 1.95, .8, .5, 28, 10, 0);
  m.part({ color: PANEL, exp: [0,1.35,0], group: 1 });
  m.box([6.45,.5,0], [.05,.04,.5]);
  m.box([2.95,.42,0], [.08,.06,.8]);

  for (const s of [1, -1]) {
    /* sayap + LERX */
    const W = { exp: [0,0,s*1.7], group: 2 };
    m.part({ paint: wing, ...W });
    m.plate([[6.4,.05,s*.62],[1.6,.03,s*3.2],[-5.7,0,s*3.2],[-5.7,0,s*.95]], .2);
    m.plate([[1.6,.03,s*3.2],[-2.2,.02,s*7.3],[-4.1,.02,s*7.35],[-5.7,0,s*3.2]], .14);
    m.part({ color: PANEL, ...W });
    m.plate([[1.6,.03,s*3.2],[-2.2,.02,s*7.3],[-2.75,.02,s*7.3],[.95,.03,s*3.2]], .165);
    m.plate([[-4.1,.02,s*7.35],[-5.7,0,s*3.2],[-5.0,0,s*3.2],[-3.4,.02,s*7.35]], .155);
    m.plate([[-5.7,0,s*3.2],[-5.7,0,s*1.7],[-5.0,0,s*1.7],[-5.0,0,s*3.2]], .15);
    /* rel dan rudal ujung sayap */
    m.part({ color: MSL, ...W });
    m.cyl([-4.3,.02,s*7.4], [-1.0,.02,s*7.4], .09, .09, 10);
    m.cyl([-1.0,.02,s*7.4], [-.4,.02,s*7.4], .09, .01, 10);
    m.part({ color: PANEL, ...W });
    m.plate([[-4.3,.02,s*7.4-.3],[-4.3,.02,s*7.4+.3],[-3.9,.02,s*7.4+.1],[-3.9,.02,s*7.4-.1]], .02);
    m.plate([[-1.7,.02,s*7.4-.2],[-1.7,.02,s*7.4+.2],[-1.35,.02,s*7.4+.06],[-1.35,.02,s*7.4-.06]], .02);
    m.part({ color: DARK, ...W });
    m.box([-4.6,.02,s*7.4], [.5,.2,.2]);

    /* kanard */
    m.part({ paint: wing, exp: [0,.9,s*1.3], group: 2 });
    m.plate([[4.6,.56,s*1.0],[3.3,.56,s*3.4],[2.55,.54,s*3.4],[2.7,.56,s*1.0]], .09);

    /* nacelle dan saluran udara */
    const E = { exp: [-1.6,0,s*.25], group: 3 };
    m.part({ paint: c => c[1] > -.3*K ? UP : LOW, exp: [0,-.8,s*.8], group: 0 });
    m.loft([[3.0,.52,.44,-.52,s*1.75],[2.0,.76,.6,-.42,s*1.7],[0,.88,.68,-.3,s*1.6],[-3,.88,.68,-.22,s*1.5],
      [-6,.78,.64,-.1,s*1.4],[-8.2,.64,.6,0,s*1.3]], 26, 2.3);
    m.part({ color: DARK, exp: [0,-.8,s*.8] });
    m.box([3.0,-.52,s*1.75], [.07,.86,1.04]);
    m.part({ color: PANEL, exp: [0,-.8,s*.8] });
    m.plate([[3.3,-.07,s*1.2],[3.3,-.07,s*2.3],[2.2,.0,s*2.25],[2.2,.0,s*1.25]], .05);

    /* mesin dan nosel */
    m.part({ color: PANEL, ...E });
    m.cyl([-8.2,0,s*1.3], [-8.9,0,s*1.3], .64, .62, 22);
    m.part({ color: METAL, mat: MAT.METAL, ...E });
    m.cyl([-8.9,0,s*1.3], [-9.6,0,s*1.3], .62, .5, 20, false);
    for (const x of [-9.15, -9.4]) m.cyl([x,0,s*1.3], [x-.05,0,s*1.3], .62 - (x < -9.3 ? .08 : .0), .62 - (x < -9.3 ? .08 : .0), 20, false);
    m.part({ color: [1,.5,.16], mat: MAT.GLOW, ...E });
    m.cyl([-9.0,0,s*1.3], [-9.04,0,s*1.3], .5, .5, 20);

    /* sirip ekor ganda dan balok ekor */
    const T = { exp: [-.5,1.25,s*.55], group: 4 };
    m.part({ paint: top, ...T });
    m.loft([[-2.5,.04,.04,.6,s*2.3],[-3.2,.34,.4,.5,s*2.3],[-6,.38,.46,.38,s*2.3],[-9.3,.22,.28,.3,s*2.25],[-10.0,.05,.06,.3,s*2.25]], 16, 2.4);
    const f = (x, y) => [x, y, s*(2.3 + (y - .8)*.05)];
    m.part({ paint: top, ...T });
    m.plate([f(-4.3,.75), f(-6.9,4.15), f(-8.5,4.15), f(-8.8,.75)], .13);
    m.part({ color: PANEL, ...T });
    m.plate([f(-7.05,.75), f(-7.7,2.4), f(-8.5,2.4), f(-8.8,.75)].map(p => [p[0] + .02, p[1], p[2]]), .15);
    m.plate([f(-6.9,4.15), f(-6.95,4.3), f(-8.55,4.3), f(-8.5,4.15)], .15);
    m.part({ color: MSL, ...T });
    m.cyl([-6.9,4.28,s*2.42], [-9.6,4.28,s*2.42], .11, .08, 10);
    m.cyl([-6.5,4.28,s*2.42], [-6.9,4.28,s*2.42], .01, .11, 10);

    /* stabilator */
    m.part({ paint: wing, exp: [-.9,0,s*1.15], group: 4 });
    m.plate([[-6.3,.12,s*2.1],[-8.0,.1,s*4.85],[-9.0,.1,s*4.85],[-9.7,.12,s*2.1]], .1);
    m.part({ color: PANEL, exp: [-.9,0,s*1.15], group: 4 });
    m.plate([[-6.3,.12,s*2.1],[-8.0,.1,s*4.85],[-8.28,.1,s*4.85],[-6.62,.12,s*2.1]], .115);

    /* gantungan dan rudal udara-ke-udara di bawah sayap */
    STORES.forEach(([k, zz]) => {
      const z = zz / K, y = STORE_TAIL[1] / K;
      m.part({ color: DARK, exp: [0,-.55,s*zz*.5] });
      m.box([-2.1,-.2,s*z], [1.4,.26,.1]);
      const P = { anim: ANIM.STORE, pivot: [k, s, 0], exp: [0,-1.1,s*zz*.5] };
      m.part({ color: MSL, ...P });
      m.cyl([-3.8,y,s*z], [-.5,y,s*z], .1, .1, 10);
      m.part({ color: DARK, ...P });
      m.cyl([-.5,y,s*z], [.3,y,s*z], .1, .01, 10);
      m.part({ color: PANEL, ...P });
      m.plate([[-3.8,y,s*z-.26],[-3.8,y,s*z+.26],[-3.35,y,s*z+.08],[-3.35,y,s*z-.08]], .02);
      m.plate([[-3.8,y-.26,s*z],[-3.8,y+.26,s*z],[-3.35,y+.08,s*z],[-3.35,y-.08,s*z]], .02);
      m.plate([[-1.6,y,s*z-.2],[-1.6,y,s*z+.2],[-1.25,y,s*z+.07],[-1.25,y,s*z-.07]], .02);
      m.plate([[-1.6,y-.2,s*z],[-1.6,y+.2,s*z],[-1.25,y+.07,s*z],[-1.25,y-.07,s*z]], .02);
    });
  }

  return {
    ...m.finish(),
    scanAxis: [-1, 0, 0], scanRange: [-11.1*K, 10.9*K],
    anchors: [
      { p: [4.8*K, 1.25*K, 0], exp: [0,1.35,0], text: 'Kanopi', group: 1 },
      { p: [-2.4*K, 0, -6.0*K], exp: [0,0,-1.7], text: 'Sayap dan kanard', group: 2 },
      { p: [-9.4*K, .5*K, 1.3*K], exp: [-1.6,0,.25], text: 'Mesin kembar', group: 3 },
      { p: [-7.4*K, 4.0*K, 2.4*K], exp: [-.5,1.25,.55], text: 'Sirip ekor ganda', group: 4 }
    ]
  };
}
