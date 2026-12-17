/* Rudal balistik antarbenua rekaan "LX-1 Lintas" (bukan tiruan jenis nyata). Tegak sepanjang +Y. */
import { createMesh, MAT, ANIM } from '../lib/mesh.js';

const WHITE = [.7,.72,.72], BLACK = [.07,.07,.08], GREY = [.5,.52,.54], RED = [.32,.34,.35], METAL = [.32,.29,.27];

export function buildICBM() {
  const m = createMesh(59);
  const tube = (y0, y1, r0, r1, segs = 32) => m.cyl([0,y0,0], [0,y1,0], r0, r1, segs);
  const checker = p => (p[1] > -1.85 && p[1] < -1.55) ? GREY : WHITE;

  /* tingkat 1 */
  const S1 = { anim: ANIM.STAGE1, exp: [0,-1.5,0], group: 1 };
  m.part({ paint: checker, ...S1 });
  /* dipotong per pita supaya pola kotak-kotak tajam */
  [-3.7,-2.75,-1.85,-1.55,-.7].reduce((a, b) => { tube(a, b, .58, .58); return b; });
  m.part({ color: BLACK, ...S1 });
  tube(-.7, -.45, .585, .51);
  tube(-3.78, -3.7, .6, .6);
  m.part({ color: METAL, mat: MAT.METAL, ...S1 });
  for (const [x, z] of [[.27,.27],[-.27,.27],[.27,-.27],[-.27,-.27]]) m.cyl([x,-3.75,z], [x,-4.12,z], .11, .19, 14, false);
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2;
    const P = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    m.part({ color: GREY, ...S1 });
    m.plate([P(.56,-2.95), P(1.02,-3.6), P(1.02,-3.82), P(.56,-3.75)], .05);
  }

  m.part({ color: GREY, ...S1 });
  for (const a of [Math.PI/4, Math.PI*5/4]) m.box([Math.cos(a)*.595, -2.2, Math.sin(a)*.595], [.05,3.0,.05]);

  /* tingkat 2 */
  const S2 = { anim: ANIM.STAGE2, exp: [0,-.35,0], group: 2 };
  m.part({ color: METAL, mat: MAT.METAL, ...S2 });
  m.cyl([0,-.45,0], [0,-.78,0], .18, .3, 16, false);
  m.part({ color: GREY, ...S2 });
  tube(-.45, .85, .5, .5);
  m.part({ color: RED, ...S2 });
  tube(.85, 1.05, .508, .508);
  m.part({ color: GREY, ...S2 });
  tube(1.05, 1.35, .5, .5);
  m.part({ color: BLACK, ...S2 });
  tube(1.35, 1.55, .505, .43);

  /* tingkat 3 */
  const S3 = { exp: [0,.55,0], group: 3 };
  m.part({ color: METAL, mat: MAT.METAL, ...S3 });
  m.cyl([0,1.55,0], [0,1.27,0], .14, .24, 14, false);
  m.part({ color: WHITE, ...S3 });
  tube(1.55, 2.6, .42, .42);
  m.part({ color: RED, ...S3 });
  tube(2.3, 2.4, .428, .428);
  m.part({ color: BLACK, ...S3 });
  for (let k = 0; k < 4; k++) m.box([Math.cos(k*Math.PI/2)*.42, 1.85, Math.sin(k*Math.PI/2)*.42], [.09,.26,.09]);

  /* kerucut hidung: dua belahan yang bisa terbuka */
  const nose = [[2.6,.425],[3.05,.375],[3.55,.26],[3.95,.12],[4.14,.004]];
  for (const s of [1, -1]) {
    m.part({ color: s > 0 ? WHITE : [.68,.7,.73], anim: ANIM.FAIRING, pivot: [s,0,0], exp: [s*.55,1.6,0], group: 4 });
    m.lathe(nose, 16, 'y', [0,0,0], s > 0 ? -Math.PI/2 : Math.PI/2, s > 0 ? Math.PI/2 : Math.PI*1.5);
  }
  m.part({ color: [.14,.14,.16], mat: MAT.METAL, exp: [0,.9,0], group: 4 });
  tube(2.6, 2.72, .3, .3, 20);
  m.cyl([0,2.72,0], [0,3.55,0], .24, .02, 20);

  return {
    ...m.finish(),
    scanAxis: [0, 1, 0], scanRange: [-4.2, 4.2],
    anchors: [
      { p: [.6,-2.4,0], exp: [0,-1.5,0], text: 'Tingkat satu', group: 1 },
      { p: [.52,.4,0], exp: [0,-.35,0], text: 'Tingkat dua', group: 2 },
      { p: [.44,2.0,0], exp: [0,.55,0], text: 'Tingkat tiga', group: 3 },
      { p: [.2,3.8,0], exp: [.55,1.6,0], text: 'Kerucut hidung', group: 4 }
    ]
  };
}
