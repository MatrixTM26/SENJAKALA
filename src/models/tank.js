/* Tank tempur utama berbentuk T-72B3. Depan ke arah +X.
   Dibangun prosedural dari siluet yang tampak di foto publik: tanpa data teknis, tanpa tanda kebangsaan.
   Angka di bawah ditulis dalam meter, lalu diskalakan oleh K. */
import { createMesh, scaled, MAT, ANIM } from '../lib/mesh.js';

export const K = .8;
const GREEN = [.17,.19,.135], ERA = [.15,.17,.115], SKIRT = [.175,.195,.14], DUST = [.27,.24,.18], STEEL = [.15,.16,.155], RUBBER = [.03,.03,.03],
  DARK = [.035,.035,.03], GLASSC = [.08,.11,.13], TRACK = [.13,.115,.1], CAST = [.165,.185,.13];

export const TURRET_PIVOT = [.35*K, 1.3*K, 0];
export const MUZZLE = [6.1*K, 1.86*K, 0];
export const TREAD = { L: 5.8*K, R: .46*K, y: .495*K, z: 1.44*K };
export const TREAD_PERIMETER = 2 * TREAD.L + 2 * Math.PI * TREAD.R;
export const WHEEL_R = .38*K;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => [a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t, a[2] + (b[2]-a[2])*t];
const dusty = (base = GREEN) => c => mix(DUST, base, clamp((c[1]/K - .25) / .7));

/* kubah cor: penampang [x, setengah lebar, setengah tinggi, tengah y] sepanjang x */
const TS = [[-1.62,.3,.14,1.46],[-1.5,.75,.3,1.6],[-1.2,1.02,.4,1.7],[-.6,1.18,.45,1.75],[.2,1.22,.47,1.77],[.9,1.16,.46,1.76],
  [1.45,1.0,.4,1.7],[1.85,.8,.34,1.64],[2.1,.52,.26,1.58],[2.22,.12,.1,1.58]];
const TE = 2.6;
function tsAt(x) {
  let i = 0;
  while (i < TS.length - 2 && x > TS[i+1][0]) i++;
  const a = TS[i], b = TS[i+1], t = clamp((x - a[0]) / (b[0] - a[0]));
  return { w: a[1] + (b[1]-a[1])*t, h: a[2] + (b[2]-a[2])*t, yc: a[3] + (b[3]-a[3])*t };
}
const roof = x => { const s = tsAt(x); return s.yc + s.h; };

/* kotak dengan kemiringan: putar tilt di sumbu z lokal, lalu yaw di sumbu y; sumbu x lokal = arah luar */
function slab(m, c, [sx, sy, sz], yaw = 0, tilt = 0) {
  const ct = Math.cos(tilt), st = Math.sin(tilt), cy = Math.cos(yaw), sy2 = Math.sin(yaw);
  const P = (i, j, k) => {
    let x = i*sx/2, y = j*sy/2, z = k*sz/2;
    [x, y] = [x*ct - y*st, x*st + y*ct];
    [x, z] = [x*cy + z*sy2, -x*sy2 + z*cy];
    return [c[0] + x, c[1] + y, c[2] + z];
  };
  m.quad(P(1,-1,-1), P(1,1,-1), P(1,1,1), P(1,-1,1));
  m.quad(P(-1,-1,1), P(-1,1,1), P(-1,1,-1), P(-1,-1,-1));
  m.quad(P(-1,1,-1), P(-1,1,1), P(1,1,1), P(1,1,-1));
  m.quad(P(-1,-1,1), P(-1,-1,-1), P(1,-1,-1), P(1,-1,1));
  m.quad(P(-1,-1,1), P(1,-1,1), P(1,1,1), P(-1,1,1));
  m.quad(P(1,-1,-1), P(-1,-1,-1), P(-1,1,-1), P(1,1,-1));
}

export function buildTank() {
  const m = scaled(createMesh(23), K);
  const gy = x => 1.3 - .32*(x - 1.5), tilt = Math.atan(-.32);

  /* ---------- lambung ---------- */
  m.part({ paint: dusty() });
  m.plate([[-3.35,.45],[-3.5,.8],[-3.38,1.28],[1.5,1.3],[3.5,.66],[3.28,.42]].map(([x, y]) => [x, y, 0]), 2.3);
  /* dek mesin: dua kisi besar dan tutup tengah */
  m.part({ color: ERA });
  m.box([-2.35,1.345,0], [1.75,.08,1.6]);
  m.part({ color: DARK });
  for (const z of [-.42, .42]) for (let i = 0; i < 9; i++) m.box([-3.05 + i*.17,1.395,z], [.07,.03,.62]);
  m.part({ color: STEEL, mat: MAT.METAL });
  m.cyl([-3.25,1.4,-.9], [-3.25,1.8,-.9], .1, .09, 10);
  /* penutup pengemudi dan periskop di glasis */
  m.part({ paint: dusty() });
  m.cyl([2.5,gy(2.5) - .05,0], [2.5,gy(2.5) + .1,0], .3, .27, 18);
  m.part({ color: GLASSC, mat: MAT.GLASS });
  for (const z of [-.24, 0, .24]) m.obox([2.77,gy(2.77) + .06,z], [.08,.06,.13], [0,0,tilt]);
  /* lapis reaktif pada glasis: tiga baris petak besar */
  m.part({ color: ERA, exp: [0,.45,0], group: 0 });
  for (const x of [2.0, 2.42, 2.84]) for (let c = -3; c <= 3; c++) {
    if (Math.abs(c) < 2 && x < 2.8) continue;
    m.obox([x,gy(x) + .04,c*.32], [.36,.06,.3], [0,0,tilt]);
  }
  m.obox([3.2,gy(3.2) + .035,-.78], [.26,.05,.46], [0,0,tilt]);
  m.obox([3.2,gy(3.2) + .035,.78], [.26,.05,.46], [0,0,tilt]);
  /* kabel derek di sisi glasis */
  m.part({ color: [.14,.12,.1] });
  for (const z of [-.98, .98]) {
    m.cyl([1.65,gy(1.65) + .05,z], [3.25,gy(3.25) + .05,z], .035, .035, 6);
    m.cyl([3.25,gy(3.25) + .05,z], [3.4,gy(3.4) - .02,z], .05, .05, 6);
  }
  /* pelat pengatur arus air dan kait derek */
  m.part({ color: ERA });
  m.plate([[3.28,.7,-1.0],[3.66,1.04,-1.0],[3.66,1.04,1.0],[3.28,.7,1.0]], .05);
  m.part({ color: STEEL, mat: MAT.METAL });
  for (const z of [-.8, .8]) m.box([3.55,.56,z], [.14,.12,.12]);

  for (const s of [1, -1]) {
    const z = s*TREAD.z / K, out = [0, 0, s*1.25];

    /* sayap: pelat tebal, kotak lapis reaktif di atasnya, apron karet hitam di depan */
    m.part({ color: ERA, exp: [0,.55,s*.9] });
    m.box([-.05,1.12,s*1.48], [6.1,.12,.74]);
    for (const x of s > 0 ? [-2.65, -1.85, 1.75, 2.55] : [-2.65, -1.85, 1.9, 2.55]) m.box([x,1.235,s*1.5], [.7,.1,.5]);
    m.plate([[-3.1,1.14,s*1.12],[-3.55,.9,s*1.12],[-3.55,.9,s*1.85],[-3.1,1.14,s*1.85]], .05);
    m.part({ color: RUBBER, mat: MAT.RUBBER, exp: [.7,0,s*.9] });
    m.plate([[3.05,1.16,s*1.12],[3.62,.56,s*1.12],[3.62,.56,s*1.86],[3.05,1.16,s*1.86]], .05);
    m.box([3.6,.58,s*1.49], [.06,.06,.76]);
    m.part({ color: [.5,.46,.34], mat: MAT.GLASS });
    m.box([3.1,1.26,s*1.42], [.1,.1,.14]);

    /* rok samping: empat panel berpaku, tepi bawah terbuka supaya roda terlihat */
    for (let i = 0; i < 4; i++) {
      const x0 = 2.95 - i*1.05;
      m.part({ color: SKIRT, exp: [(i - 1.5)*.2,.15,s*2.0], group: 1 });
      m.box([x0 - .5,.78,s*1.82], [1.0,.6,.05]);
      m.part({ color: DARK, exp: [(i - 1.5)*.2,.15,s*2.0], group: 1 });
      m.box([x0 - .5,1.1,s*1.8], [1.02,.05,.08]);
      for (let r = 0; r < 6; r++) for (const y of [.55, 1.0]) m.box([x0 - .9 + r*.16,y,s*1.85], [.03,.03,.02]);
    }
    /* tangki bahan bakar di sayap kanan, kotak perkakas di kiri */
    if (s > 0) {
      m.part({ paint: dusty(ERA), exp: [0,.9,s*1.0] });
      m.loft([[-1.3,.05,.05,1.35,1.5],[-1.2,.22,.15,1.35,1.5],[1.2,.22,.15,1.35,1.5],[1.3,.05,.05,1.35,1.5]], 14, 3.2);
      m.part({ color: STEEL, mat: MAT.METAL, exp: [0,.9,s*1.0] });
      for (const x of [-.7, 0, .7]) m.box([x,1.35,1.5], [.05,.34,.46]);
    } else {
      m.part({ paint: dusty(ERA), exp: [0,.9,s*1.0] });
      m.box([.5,1.3,-1.46], [1.1,.3,.5]);
      m.part({ color: DARK, exp: [0,.9,s*1.0] });
      m.box([.5,1.46,-1.46], [1.12,.03,.52]);
    }

    /* roda: dua ban karet, cakram baja dengan enam lubang berpola kipas */
    const wheel = (x, y, r, kind = 0) => {
      const base = { anim: ANIM.WHEEL, pivot: [x*K, y*K, z*K], exp: out, group: 1 };
      m.part({ color: RUBBER, mat: MAT.RUBBER, ...base });
      for (const q of [-1, 1]) m.cyl([x,y,z + q*.07], [x,y,z + q*.25], r, r, 24);
      m.part({ color: STEEL, mat: MAT.METAL, ...base });
      m.cyl([x,y,z - .26], [x,y,z + .26], r*.72, r*.72, 20);
      m.cyl([x,y,z + s*.255], [x,y,z + s*.3], r*.68, r*.68, 20);
      m.part({ color: DARK, ...base });
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * Math.PI * 2 + .3;
        m.box([x + Math.cos(a)*r*.47, y + Math.sin(a)*r*.47, z + s*.305], [r*.4,r*.17,.03], a + .65);
      }
      m.part({ color: STEEL, mat: MAT.METAL, ...base });
      m.cyl([x,y,z + s*.3], [x,y,z + s*.36], r*.22, r*.18, 12);
      if (kind === 1) for (let k = 0; k < 15; k++) {
        const a = k / 15 * Math.PI*2;
        for (const q of [-1, 1]) m.box([x + Math.cos(a)*(r + .02), y + Math.sin(a)*(r + .02), z + q*.18], [.11,.09,.1], a);
      }
    };
    [-1.95,-1.15,-.35,.45,1.25,2.05].forEach(x => wheel(x, .43, .37));
    wheel(-2.9, .495, .4, 1);   /* roda penggerak */
    wheel(2.9, .495, .4);       /* roda pemandu */
    for (const x of [-1.5, -.1, 1.3]) {
      const base = { anim: ANIM.WHEEL, pivot: [x*K, .8*K, z*K], exp: out, group: 1 };
      m.part({ color: RUBBER, mat: MAT.RUBBER, ...base });
      m.cyl([x,.8,z - .1], [x,.8,z + .1], .12, .12, 14);
      m.part({ color: STEEL, mat: MAT.METAL, ...base });
      m.cyl([x,.8,z + s*.1], [x,.8,z + s*.13], .06, .05, 8);
    }

    /* mata rantai: koordinat lokal, shader menempatkannya di lintasan stadion */
    const N = 96;
    for (let i = 0; i < N; i++) {
      const base = { anim: ANIM.TREAD, pivot: [i / N, s*TREAD.z, 0], exp: [0,-.35,s*1.6], group: 1 };
      m.part({ color: TRACK, mat: MAT.RUBBER, ...base });
      m.box([0,0,0], [.12,.05,.56]);
      m.box([0,-.05,0], [.04,.06,.07]);
      m.part({ color: DARK, ...base });
      m.box([0,.04,0], [.05,.035,.5]);
    }
  }

  /* belakang: gelondongan penarik di atas dudukan */
  m.part({ color: [.17,.145,.11], exp: [-1.2,.5,0] });
  m.cyl([-3.72,1.58,-1.15], [-3.72,1.58,1.15], .17, .17, 14);
  m.part({ color: STEEL, mat: MAT.METAL, exp: [-1.2,.5,0] });
  for (const z of [-.7, .7]) m.box([-3.58,1.46,z], [.12,.34,.1]);

  /* ---------- kubah cor ---------- */
  const T = { anim: ANIM.TURRET, pivot: TURRET_PIVOT, exp: [0,1.9,0], group: 2 };
  m.part({ color: DARK, ...T });
  m.cyl([.35,1.29,0], [.35,1.42,0], 1.1, 1.1, 30);
  m.part({ paint: dusty(CAST), ...T });
  m.loft(TS, 40, TE);
  /* topeng meriam dan penutup kanvas */
  m.part({ paint: dusty(CAST), ...T });
  m.obox([2.12,1.85,0], [.42,.74,1.0], [0,0,0]);
  m.obox([2.0,1.85,0], [.4,.62,1.2], [0,0,0]);
  m.part({ color: [.2,.22,.17], mat: MAT.RUBBER, ...T });
  m.cyl([2.3,1.86,0], [2.8,1.86,0], .3, .15, 14);

  /* lapis reaktif membentuk V di muka kubah: dua tingkat blok miring */
  const CONT = [[2.12,.52],[1.85,.8],[1.45,1.0],[.9,1.16],[.35,1.22]];
  m.part({ color: ERA, ...T });
  for (const s of [1, -1]) for (let k = 0; k < 4; k++) {
    const [x0, z0] = CONT[k], [x1, z1] = CONT[k+1], dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    const nx = dz/len, nz = -dx/len, mx = (x0 + x1)/2, mz = (z0 + z1)/2, yaw = Math.atan2(-s*nz, nx);
    slab(m, [mx + nx*.1, roof(mx) - .2, s*(mz + nz*.1)], [.18,.36,len*1.06], yaw, .5);
    slab(m, [mx - nx*.12 - .12, roof(mx - .12) - .02, s*(mz - nz*.12)], [.17,.32,len*1.06], yaw, .3);
  }
  /* petak-petak lapis reaktif di atap */
  for (const s of [1, -1]) for (const x of [.5, .82]) for (const z of [.52, .78, 1.0]) {
    if (s > 0 && x < .6 && z < .7) continue;
    m.obox([x,roof(x) + .03,s*z], [.24,.06,.21], [0,0,0]);
  }
  /* peluncur granat asap: dua baris tiga tabung di tiap pipi */
  m.part({ color: DARK, ...T });
  for (const s of [1, -1]) for (let r = 0; r < 2; r++) for (let q = 0; q < 3; q++) {
    const a = [1.1 + q*.1, roof(1.1) - .06 + r*.1, s*(1.12 + q*.04)];
    m.cyl(a, [a[0] + .26, a[1] + .06, a[2] + s*.1], .04, .04, 8);
  }
  /* alat bidik penembak (kiri) dengan dua lensa, lampu sorot di kiri topeng */
  m.part({ paint: dusty(CAST), ...T });
  m.box([1.0,roof(1.0) + .2,-.5], [.56,.4,.56]);
  m.box([2.0,1.86,-.78], [.3,.3,.36]);
  m.part({ color: DARK, ...T });
  m.box([1.0,roof(1.0) + .42,-.5], [.6,.04,.6]);
  m.part({ color: GLASSC, mat: MAT.GLASS, ...T });
  for (const z of [-.34, -.66]) m.cyl([1.27,roof(1.0) + .22,z], [1.33,roof(1.0) + .22,z], .09, .09, 12);
  m.box([2.17,1.87,-.78], [.02,.2,.24]);
  /* kupola komandan (kanan) dengan senapan mesin berat, palka penembak (kiri) */
  m.part({ paint: dusty(CAST), ...T });
  m.cyl([-.15,2.2,.56], [-.15,2.46,.56], .36, .32, 22);
  m.cyl([-.4,2.2,-.62], [-.4,2.3,-.62], .32, .3, 20);
  m.part({ color: DARK, ...T });
  m.cyl([-.15,2.46,.56], [-.15,2.52,.56], .31, .31, 20);
  m.part({ color: GLASSC, mat: MAT.GLASS, ...T });
  for (let k = 0; k < 8; k++) { const a = k/8*Math.PI*2; m.box([-.15 + Math.cos(a)*.35, 2.4, .56 + Math.sin(a)*.35], [.06,.09,.11], -a); }
  m.part({ color: STEEL, mat: MAT.METAL, ...T });
  m.cyl([-.05,2.66,.56], [1.0,2.72,.56], .03, .03, 8);
  m.box([-.1,2.64,.56], [.38,.11,.11]);
  m.cyl([-.15,2.52,.56], [-.08,2.64,.56], .03, .03, 6);
  /* kotak simpanan di belakang kubah dan antena */
  m.part({ paint: dusty(ERA), ...T });
  m.box([-1.78,1.72,0], [.5,.42,1.1]);
  m.part({ color: DARK, ...T });
  for (let i = -2; i <= 2; i++) m.box([-2.04,1.72,i*.2], [.03,.36,.04]);
  m.part({ color: STEEL, mat: MAT.METAL, ...T });
  m.cyl([-1.0,2.22,.95], [-1.0,2.48,.95], .07, .06, 8);
  m.cyl([-1.0,2.46,.95], [-1.5,4.6,1.0], .014, .006, 5);

  /* laras: kerah di pangkal, pengusir gas di dua pertiga panjang, ikut terhentak */
  const B = { anim: ANIM.BARREL, pivot: TURRET_PIVOT, exp: [1.5,1.9,0], group: 3 };
  m.part({ paint: dusty(CAST), ...B });
  m.cyl([2.7,1.86,0], [3.1,1.86,0], .14, .12, 18);
  m.cyl([3.1,1.86,0], [6.0,1.86,0], .108, .09, 18);
  m.cyl([4.3,1.86,0], [5.05,1.86,0], .145, .145, 18);
  m.part({ color: STEEL, mat: MAT.METAL, ...B });
  for (const x of [4.3, 5.0]) m.cyl([x,1.86,0], [x + .06,1.86,0], .16, .16, 18);
  m.cyl([5.9,1.86,0], [6.1,1.86,0], .108, .108, 16);

  return {
    ...m.finish(),
    scanAxis: [-1, 0, 0], scanRange: [-6.2*K, 3.9*K],
    anchors: [
      { p: [1.1*K,.45*K,1.9*K], exp: [0,.15,2.0], text: 'Rantai dan roda', group: 1 },
      { p: [-.5*K,2.5*K,.5*K], exp: [0,1.9,0], text: 'Kubah putar', group: 2 },
      { p: [4.8*K,2.0*K,0], exp: [1.5,1.9,0], text: 'Meriam utama', group: 3 },
      { p: [2.7*K,1.0*K,-.7*K], exp: [0,0,0], text: 'Lambung', group: 0 }
    ]
  };
}
