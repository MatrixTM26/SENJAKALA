/* Pembangun mesh prosedural.
   Tiap vertex: posisi3 normal3 warna3 pusat3 poros3 urai3 meta4(anim, material, acak, grup) barisentrik3 = 25 float */
import { rng } from "./math.js";

export const STRIDE = 25;
export const MAT = { PAINT: 0, METAL: 1, GLASS: 2, GLOW: 3, RUBBER: 4 };
export const ANIM = {
    NONE: 0,
    WHEEL: 1,
    PROP: 2,
    TURRET: 3,
    BARREL: 4,
    TREAD: 5,
    STAGE1: 6,
    STAGE2: 7,
    HATCH: 8,
    STORE: 9,
    DOOR: 10,
    FAIRING: 11
};

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
];
const norm = (v, fb = [0, 1, 0]) => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return l > 1e-7 ? [v[0] / l, v[1] / l, v[2] / l] : fb;
};
const add = (a, b, k = 1) => [
    a[0] + b[0] * k,
    a[1] + b[1] * k,
    a[2] + b[2] * k
];

export function createMesh(seed = 1) {
    const data = [];
    const R = rng(seed);
    const base = {
        color: [0.5, 0.5, 0.5],
        paint: null,
        mat: 0,
        anim: 0,
        pivot: [0, 0, 0],
        exp: [0, 0, 0],
        group: 0
    };
    let S = base;

    const part = o => {
        S = { ...base, ...o };
    };

    function tri(p, n, hide = [0, 0, 0]) {
        const [a, b, c] = p;
        if (!n) {
            const f = norm(cross(sub(b, a), sub(c, a)));
            n = [f, f, f];
        }
        const cent = [
            (a[0] + b[0] + c[0]) / 3,
            (a[1] + b[1] + c[1]) / 3,
            (a[2] + b[2] + c[2]) / 3
        ];
        const col = S.paint ? S.paint(cent) : S.color;
        const s = R();
        for (let i = 0; i < 3; i++) {
            data.push(
                ...p[i],
                ...n[i],
                ...col,
                ...cent,
                ...S.pivot,
                ...S.exp,
                S.anim,
                S.mat,
                s,
                S.group,
                (i === 0 ? 1 : 0) + hide[0],
                (i === 1 ? 1 : 0) + hide[1],
                (i === 2 ? 1 : 0) + hide[2]
            );
        }
    }
    function quad(a, b, c, d, n) {
        tri([a, b, c], n && [n[0], n[1], n[2]], [0, 1, 0]);
        tri([a, c, d], n && [n[0], n[2], n[3]], [0, 0, 1]);
    }
    /* kisi cincin -> permukaan halus */
    function surface(rings, closed = true) {
        const n = rings.length,
            m = rings[0].length;
        const nor = rings.map((r, i) =>
            r.map((_, j) => {
                const du = sub(
                    rings[Math.min(i + 1, n - 1)][j],
                    rings[Math.max(i - 1, 0)][j]
                );
                const dv = sub(
                    rings[i][closed ? (j + 1) % m : Math.min(j + 1, m - 1)],
                    rings[i][closed ? (j - 1 + m) % m : Math.max(j - 1, 0)]
                );
                return norm(cross(dv, du), norm(du));
            })
        );
        for (let i = 0; i < n - 1; i++)
            for (let j = 0; j < (closed ? m : m - 1); j++) {
                const k = (j + 1) % m;
                quad(
                    rings[i][j],
                    rings[i + 1][j],
                    rings[i + 1][k],
                    rings[i][k],
                    [nor[i][j], nor[i + 1][j], nor[i + 1][k], nor[i][k]]
                );
            }
    }
    /* penampang superelips sepanjang X: [x, setengahLebar, setengahTinggi, y, z] */
    function loft(sections, segs = 24, e = 2.2) {
        surface(
            sections.map(([x, w, h, yc = 0, zc = 0]) =>
                Array.from({ length: segs }, (_, j) => {
                    const t = (j / segs) * Math.PI * 2,
                        c = Math.cos(t),
                        s = Math.sin(t);
                    return [
                        x,
                        yc + h * Math.sign(s) * Math.abs(s) ** (2 / e),
                        zc + w * Math.sign(c) * Math.abs(c) ** (2 / e)
                    ];
                })
            )
        );
    }
    /* benda putar: profil [[sepanjangSumbu, radius]] */
    function lathe(
        profile,
        segs = 24,
        axis = "x",
        c = [0, 0, 0],
        from = 0,
        to = Math.PI * 2
    ) {
        const full = to - from >= Math.PI * 2 - 1e-6;
        surface(
            profile.map(([a, r]) =>
                Array.from({ length: full ? segs : segs + 1 }, (_, j) => {
                    const t = from + ((to - from) * j) / segs;
                    return axis === "x"
                        ? [
                              c[0] + a,
                              c[1] + r * Math.sin(t),
                              c[2] + r * Math.cos(t)
                          ]
                        : [
                              c[0] + r * Math.cos(t),
                              c[1] + a,
                              c[2] + r * Math.sin(t)
                          ];
                })
            ),
            full
        );
    }
    function cyl(p0, p1, r0, r1 = r0, segs = 16, caps = true) {
        const ax = norm(sub(p1, p0));
        const u = norm(
                cross(ax, Math.abs(ax[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])
            ),
            v = cross(ax, u);
        const dirs = Array.from({ length: segs }, (_, j) => {
            const t = (j / segs) * Math.PI * 2;
            return add(
                [u[0] * Math.cos(t), u[1] * Math.cos(t), u[2] * Math.cos(t)],
                v,
                Math.sin(t)
            );
        });
        const A = dirs.map(d => add(p0, d, r0)),
            B = dirs.map(d => add(p1, d, r1));
        for (let j = 0; j < segs; j++) {
            const k = (j + 1) % segs;
            quad(A[j], B[j], B[k], A[k], [dirs[j], dirs[j], dirs[k], dirs[k]]);
        }
        if (caps)
            [
                [p0, A, -1, r0],
                [p1, B, 1, r1]
            ].forEach(([p, ring, s, r]) => {
                if (r < 0.002) return;
                const nn = [ax[0] * s, ax[1] * s, ax[2] * s];
                for (let j = 0; j < segs; j++)
                    tri(
                        [p, ring[j], ring[(j + 1) % segs]],
                        [nn, nn, nn],
                        [0, 1, 1]
                    );
            });
    }
    /* poligon datar cembung yang diberi ketebalan */
    function plate(pts, t) {
        const n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
        const top = pts.map(p => add(p, n, t / 2)),
            bot = pts.map(p => add(p, n, -t / 2));
        const neg = [-n[0], -n[1], -n[2]],
            k = pts.length;
        for (let i = 1; i < k - 1; i++) {
            const hide = [0, i + 1 < k - 1 ? 1 : 0, i > 1 ? 1 : 0];
            tri([top[0], top[i], top[i + 1]], [n, n, n], hide);
            tri([bot[0], bot[i], bot[i + 1]], [neg, neg, neg], hide);
        }
        for (let i = 0; i < k; i++)
            quad(bot[i], bot[(i + 1) % k], top[(i + 1) % k], top[i]);
    }
    /* sisi miring dari alas ke atap (jumlah titik sama) */
    function frustum(a, b) {
        const k = a.length;
        for (let i = 0; i < k; i++)
            quad(a[i], a[(i + 1) % k], b[(i + 1) % k], b[i]);
        for (let i = 1; i < k - 1; i++) {
            const hide = [0, i + 1 < k - 1 ? 1 : 0, i > 1 ? 1 : 0];
            tri([a[0], a[i], a[i + 1]], null, hide);
            tri([b[0], b[i], b[i + 1]], null, hide);
        }
    }
    function box([cx, cy, cz], [sx, sy, sz], rz = 0) {
        const c = Math.cos(rz),
            s = Math.sin(rz);
        const P = (i, j, k) => {
            const x = (i * sx) / 2,
                y = (j * sy) / 2;
            return [cx + x * c - y * s, cy + x * s + y * c, cz + (k * sz) / 2];
        };
        quad(P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), P(1, -1, 1));
        quad(P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), P(-1, -1, -1));
        quad(P(-1, 1, -1), P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1));
        quad(P(-1, -1, 1), P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1));
        quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1));
        quad(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1));
    }
    function sphere([cx, cy, cz], rx, ry, rz, segs = 20, rows = 10, yMin = -1) {
        const a0 = Math.asin(yMin);
        surface(
            Array.from({ length: rows + 1 }, (_, i) => {
                const la = a0 + ((Math.PI / 2 - a0) * i) / rows;
                return Array.from({ length: segs }, (_, j) => {
                    const lo = (j / segs) * Math.PI * 2;
                    return [
                        cx + rx * Math.cos(la) * Math.cos(lo),
                        cy + ry * Math.sin(la),
                        cz + rz * Math.cos(la) * Math.sin(lo)
                    ];
                });
            })
        );
    }
    const finish = () => ({
        data: new Float32Array(data),
        count: data.length / STRIDE
    });

    return {
        part,
        tri,
        quad,
        surface,
        loft,
        lathe,
        cyl,
        plate,
        frustum,
        box,
        sphere,
        finish
    };
}
