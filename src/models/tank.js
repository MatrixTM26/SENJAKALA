/* Tank tempur utama berbentuk T-72B3. Depan ke arah +X.
   Dibangun prosedural dari siluet yang tampak di foto publik: tanpa data teknis, tanpa tanda kebangsaan.
   Angka di bawah ditulis dalam meter, lalu diskalakan oleh K. */
import { createMesh, scaled, MAT, ANIM } from '../lib/mesh.js';

export const K = .8;
const GREEN = [.2,.25,.15], DKGRN = [.14,.17,.105], DUST = [.4,.34,.22], STEEL = [.23,.22,.2], RUBBER = [.06,.06,.055], DARK = [.04,.04,.035], GLASSC = [.1,.16,.18], TRACK = [.1,.095,.085];

export const TURRET_PIVOT = [.35*K, 1.3*K, 0];
export const MUZZLE = [6.1*K, 1.86*K, 0];
export const TREAD = { L: 5.8*K, R: .46*K, y: .495*K, z: 1.44*K };
export const TREAD_PERIMETER = 2 * TREAD.L + 2 * Math.PI * TREAD.R;
export const WHEEL_R = .38*K;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => [a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t, a[2] + (b[2]-a[2])*t];
const dusty = c => mix(DUST, GREEN, clamp((c[1]/K - .3) / .8));

/* kurva superelips pada denah kubah */
const sup = (t, rx, rz, e) => { const c = Math.cos(t), s = Math.sin(t); return [Math.sign(c)*Math.abs(c)**(2/e)*rx, Math.sign(s)*Math.abs(s)**(2/e)*rz]; };
/* tinggi y, jari-jari x, jari-jari z, geser x */
const LV = [[1.3,1.65,1.15,0],[1.62,1.68,1.22,0],[1.88,1.6,1.18,-.05],[2.08,1.45,1.02,-.12],[2.2,1.25,.85,-.14]];
const E = 2.5, CX = .25;
function level(y) {
  let i = 0;
  while (i < LV.length - 2 && y > LV[i+1][0]) i++;
  const a = LV[i], b = LV[i+1], t = clamp((y - a[0]) / (b[0] - a[0]));
  return [1, 2, 3].map(k => a[k] + (b[k] - a[k]) * t);
}
/* titik di kulit kubah (sudut parametrik t, tinggi y, menjauh d) beserta arah luar pada denah */
function skin(t, y, d = 0) {
  const [rx, rz, dx] = level(y), [px, pz] = sup(t, rx, rz, E);
  let nx = Math.sign(px)*Math.abs(px/rx)**(E-1)/rx, nz = Math.sign(pz)*Math.abs(pz/rz)**(E-1)/rz;
  const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l;
  return { p: [CX + dx + px + nx*d, y, pz + nz*d], n: [nx, nz], yaw: Math.atan2(-nz, nx) };
}

export function buildTank() {
  const m = scaled(createMesh(23), K);

  /* lambung: profil samping dengan pelat glasis miring */
  const gy = x => 1.3 - .32*(x - 1.5), tilt = Math.atan(-.32);
  m.part({ paint: dusty });
  m.plate([[-3.35,.45],[-3.5,.8],[-3.38,1.28],[1.5,1.3],[3.5,.66],[3.28,.42]].map(([x, y]) => [x, y, 0]), 2.3);
  /* dek mesin */
  m.part({ color: DKGRN });
  m.box([-2.4,1.35,0], [1.7,.09,1.5]);
  m.part({ color: DARK });
  for (let i = 0; i < 9; i++) m.box([-3.0 + i*.17,1.405,0], [.07,.03,1.2]);
  m.part({ color: STEEL, mat: MAT.METAL });
  m.cyl([-3.25,1.4,-.85], [-3.25,1.78,-.85], .1, .09, 10);
  /* kap lampu dan penutup pengemudi di glasis */
  m.part({ paint: dusty });
  m.cyl([2.45,gy(2.45) - .05,0], [2.45,gy(2.45) + .08,0], .27, .25, 18);
  m.part({ color: GLASSC, mat: MAT.GLASS });
  for (const z of [-.2, 0, .2]) m.obox([2.68,gy(2.68) + .05,z], [.07,.05,.11], [0,0,tilt]);
  /* lapis reaktif pada glasis */
  m.part({ color: DKGRN, exp: [0,.45,0], group: 0 });
  for (const x of [2.0, 2.28, 2.56, 2.84, 3.12]) for (let c = -4; c <= 4; c++) {
    if (Math.abs(c) < 2 && x < 2.7) continue;
    m.obox([x,gy(x) + .035,c*.25], [.2,.05,.215], [0,0,tilt]);
  }
  /* pelat pengatur arus air dan kait derek */
  m.part({ color: DKGRN });
  m.plate([[3.28,.7,-1.0],[3.6,1.02,-1.0],[3.6,1.02,1.0],[3.28,.7,1.0]], .04);
  m.part({ color: STEEL, mat: MAT.METAL });
  for (const z of [-.9, .9]) m.box([3.52,.6,z], [.12,.1,.12]);

  for (const s of [1, -1]) {
    const z = s*TREAD.z / K, out = [0, 0, s*1.25];

    /* sayap lambung, lumpur depan dan lampu */
    m.part({ color: DKGRN, exp: [0,.55,s*.9] });
    m.box([-.05,1.08,s*1.48], [6.1,.05,.72]);
    m.plate([[3.0,1.08,s*1.12],[3.5,.8,s*1.12],[3.5,.8,s*1.84],[3.0,1.08,s*1.84]], .05);
    m.plate([[-3.1,1.08,s*1.12],[-3.55,.9,s*1.12],[-3.55,.9,s*1.84],[-3.1,1.08,s*1.84]], .05);
    m.part({ color: [.42,.38,.26], mat: MAT.GLASS });
    m.box([3.18,1.19,s*1.42], [.12,.1,.14]);

    /* rok samping karet: empat panel, tepi bawah dibiarkan terbuka agar roda terlihat */
    for (let i = 0; i < 4; i++) {
      const x0 = 2.95 - i*1.05;
      m.part({ color: DKGRN, exp: [(i - 1.5)*.2,.15,s*2.0], group: 1 });
      m.box([x0 - .5,.8,s*1.82], [1.0,.58,.05]);
      m.part({ color: RUBBER, mat: MAT.RUBBER, exp: [(i - 1.5)*.2,.15,s*2.0], group: 1 });
      for (const y of [.58, .8, 1.02]) m.box([x0 - .5,y,s*1.855], [.96,.03,.03]);
    }
    /* tangki bahan bakar di sayap kanan, kotak perkakas di kiri */
    if (s > 0) {
      m.part({ paint: dusty, exp: [0,.9,s*1.0] });
      m.loft([[-1.3,.05,.05,1.3,1.47],[-1.2,.27,.2,1.3,1.47],[1.2,.27,.2,1.3,1.47],[1.3,.05,.05,1.3,1.47]], 14, 3.2);
      m.part({ color: STEEL, mat: MAT.METAL, exp: [0,.9,s*1.0] });
      for (const x of [-.7, 0, .7]) m.box([x,1.3,1.47], [.05,.44,.56]);
    } else {
      m.part({ paint: dusty, exp: [0,.9,s*1.0] });
      m.box([.55,1.24,-1.45], [1.0,.28,.44]);
    }
    /* drum bahan bakar di belakang */
    m.part({ color: DKGRN, exp: [-.8,.7,s*.8] });
    m.cyl([-3.0,1.4,s*1.42], [-2.1,1.4,s*1.42], .26, .26, 18);
    m.part({ color: STEEL, mat: MAT.METAL, exp: [-.8,.7,s*.8] });
    for (const x of [-2.9, -2.2]) m.cyl([x,1.4,s*1.42], [x + .05,1.4,s*1.42], .275, .275, 18, false);

    /* roda: dua ban karet, cakram baja berlubang, tutup poros */
    const wheel = (x, y, r, kind = 0) => {
      const base = { anim: ANIM.WHEEL, pivot: [x*K, y*K, z*K], exp: out, group: 1 };
      m.part({ color: RUBBER, mat: MAT.RUBBER, ...base });
      for (const q of [-1, 1]) m.cyl([x,y,z + q*.07], [x,y,z + q*.25], r, r, 24);
      m.part({ color: STEEL, mat: MAT.METAL, ...base });
      m.cyl([x,y,z - .26], [x,y,z + .26], r*.7, r*.7, 20);
      m.part({ color: DARK, ...base });
      for (let k = 0; k < 6; k++) {
        const a = k / 6 * Math.PI * 2 + .26;
        m.box([x + Math.cos(a)*r*.46, y + Math.sin(a)*r*.46, z + s*.265], [r*.22,r*.14,.02], a);
      }
      m.part({ color: STEEL, mat: MAT.METAL, ...base });
      m.cyl([x,y,z + s*.26], [x,y,z + s*.33], r*.2, r*.16, 12);
      if (kind === 1) for (let k = 0; k < 15; k++) {
        const a = k / 15 * Math.PI*2;
        for (const q of [-1, 1]) m.box([x + Math.cos(a)*(r + .02), y + Math.sin(a)*(r + .02), z + q*.18], [.11,.09,.1], a);
      }
    };
    [-1.95,-1.15,-.35,.45,1.25,2.05].forEach(x => wheel(x, .43, .37));
    wheel(-2.9, .495, .4, 1);   /* roda penggerak */
    wheel(2.9, .495, .4);       /* roda pemandu */
    /* roller pengembali */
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

  /* belakang: gelondongan penarik dan dudukannya */
  m.part({ color: [.3,.24,.17], exp: [-1.2,.5,0] });
  m.cyl([-3.7,1.55,-1.15], [-3.7,1.55,1.15], .17, .17, 14);
  m.part({ color: STEEL, mat: MAT.METAL, exp: [-1.2,.5,0] });
  for (const z of [-.7, .7]) m.box([-3.58,1.45,z], [.12,.34,.1]);

  /* kubah cor: cincin lapisan kubah dengan atap datar */
  const T = { anim: ANIM.TURRET, pivot: TURRET_PIVOT, exp: [0,1.9,0], group: 2 };
  m.part({ color: DARK, ...T });
  m.cyl([TURRET_PIVOT[0]/K,1.29,0], [TURRET_PIVOT[0]/K,1.4,0], 1.05, 1.05, 30);
  m.part({ paint: dusty, ...T });
  const segs = 40;
  const ring = ([y, rx, rz, dx]) => Array.from({ length: segs }, (_, j) => {
    const [px, pz] = sup(j / segs * Math.PI*2, rx, rz, E);
    return [CX + dx + px, y, pz];
  });
  const rings = LV.map(ring);
  m.surface(rings);
  const roof = rings[rings.length - 1], c0 = [CX + LV[4][3], LV[4][0], 0];
  for (let j = 0; j < segs; j++) m.tri([c0, roof[j], roof[(j + 1) % segs]], null, [1, 0, 1]);
  /* topeng meriam cor */
  m.part({ paint: dusty, ...T });
  m.sphere([1.98,1.86,0], .46, .42, .52, 20, 10);
  m.part({ color: RUBBER, mat: MAT.RUBBER, ...T });
  m.cyl([2.3,1.86,0], [2.62,1.86,0], .27, .14, 14);

  /* lapis reaktif membentuk huruf V di muka kubah, dua baris */
  m.part({ color: DKGRN, ...T });
  for (const y of [1.76, 2.0]) for (const s of [1, -1]) for (const t of [.2, .42, .64, .86, 1.08]) {
    const k = skin(s*t, y, .07);
    m.obox([k.p[0], y, k.p[2]], [.12,.2,.3], [0,k.yaw,0]);
  }
  /* peluncur granat asap, tiga tabung tiap sisi */
  m.part({ color: DARK, ...T });
  for (const s of [1, -1]) for (let q = 0; q < 3; q++) {
    const k = skin(s*(1.2 + q*.075), 2.02, .03), a = k.p, d = [k.n[0]*.1 + .2, .06, k.n[1]*.1];
    m.cyl(a, [a[0] + d[0], a[1] + d[1], a[2] + d[2]], .04, .04, 8);
  }
  /* kerangkeng di belakang kubah */
  m.part({ color: DKGRN, ...T });
  const cage = [];
  for (let i = 0; i <= 12; i++) cage.push(skin(Math.PI*(.66 + .68*i/12), 1.78, .17));
  cage.forEach((k, i) => m.box([k.p[0], 1.78, k.p[2]], [.03,.55,.03]));
  for (const y of [1.52, 2.04]) for (let i = 0; i < 12; i++) {
    const a = skin(Math.PI*(.66 + .68*i/12), y, .17), b = skin(Math.PI*(.66 + .68*(i + 1)/12), y, .17);
    const dx = b.p[0] - a.p[0], dz = b.p[2] - a.p[2];
    m.obox([(a.p[0] + b.p[0])/2, y, (a.p[2] + b.p[2])/2], [Math.hypot(dx, dz) + .02,.04,.03], [0, Math.atan2(-dz, dx), 0]);
  }
  /* alat bidik penembak (kiri) dan lampu sorot */
  m.part({ paint: dusty, ...T });
  m.box([1.0,2.36,-.56], [.72,.34,.52]);
  m.box([1.9,1.9,-.66], [.3,.3,.34]);
  m.part({ color: GLASSC, mat: MAT.GLASS, ...T });
  m.box([1.37,2.38,-.7], [.02,.14,.16]);
  m.box([1.37,2.38,-.44], [.02,.14,.16]);
  m.box([2.06,1.9,-.66], [.02,.2,.24]);
  /* kupola komandan (kanan) dengan senapan mesin berat */
  m.part({ paint: dusty, ...T });
  m.cyl([-.05,2.2,.55], [-.05,2.44,.55], .35, .32, 22);
  m.cyl([-.05,2.2,-.58], [-.05,2.3,-.58], .3, .29, 20);
  m.part({ color: DARK, ...T });
  m.cyl([-.05,2.44,.55], [-.05,2.5,.55], .3, .3, 20);
  m.part({ color: GLASSC, mat: MAT.GLASS, ...T });
  for (let k = 0; k < 8; k++) { const a = k/8*Math.PI*2; m.box([-.05 + Math.cos(a)*.34, 2.38, .55 + Math.sin(a)*.34], [.06,.08,.1], -a); }
  m.part({ color: STEEL, mat: MAT.METAL, ...T });
  m.cyl([.05,2.62,.55], [1.1,2.68,.55], .028, .028, 8);
  m.box([.0,2.6,.55], [.35,.1,.1]);
  m.cyl([-.05,2.5,.55], [.0,2.6,.55], .03, .03, 6);
  m.cyl([-1.0,2.15,.92], [-1.45,4.3,.98], .014, .006, 5);

  /* laras 125 mm: pengusir gas di dua pertiga panjang, ikut terhentak */
  const B = { anim: ANIM.BARREL, pivot: TURRET_PIVOT, exp: [1.5,1.9,0], group: 3 };
  m.part({ paint: dusty, ...B });
  m.cyl([1.9,1.86,0], [6.0,1.86,0], .105, .088, 18);
  m.cyl([4.35,1.86,0], [5.05,1.86,0], .14, .14, 18);
  m.part({ color: STEEL, mat: MAT.METAL, ...B });
  for (const x of [4.35, 5.0]) m.cyl([x,1.86,0], [x + .06,1.86,0], .155, .155, 18);
  m.cyl([5.9,1.86,0], [6.1,1.86,0], .105, .105, 16);

  return {
    ...m.finish(),
    scanAxis: [-1, 0, 0], scanRange: [-6.2*K, 3.8*K],
    anchors: [
      { p: [1.1*K,.45*K,1.9*K], exp: [0,.15,2.0], text: 'Rantai dan roda', group: 1 },
      { p: [-.5*K,2.5*K,.5*K], exp: [0,1.9,0], text: 'Kubah putar', group: 2 },
      { p: [4.8*K,2.0*K,0], exp: [1.5,1.9,0], text: 'Meriam utama', group: 3 },
      { p: [2.7*K,1.0*K,-.7*K], exp: [0,0,0], text: 'Lambung', group: 0 }
    ]
  };
}
