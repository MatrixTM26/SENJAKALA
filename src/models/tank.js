/* Tank tempur rekaan "BD-90 Badak". Depan ke arah +X. */
import { createMesh, MAT, ANIM } from "../lib/mesh.js";

const OLIVE = [0.25, 0.27, 0.15],
    OLIVE2 = [0.17, 0.19, 0.11],
    SAND = [0.45, 0.37, 0.2],
    DARK = [0.05, 0.05, 0.045],
    RUBBER = [0.07, 0.07, 0.065],
    STEEL = [0.24, 0.23, 0.2];

export const TURRET_PIVOT = [-0.25, 1.35, 0];
export const MUZZLE = [4.8, 1.72, 0];
export const TREAD = { L: 4.9, R: 0.56, y: 0.55, z: 1.38 };
export const TREAD_PERIMETER = 2 * TREAD.L + 2 * Math.PI * TREAD.R;

/* loreng dari posisi segitiga */
const camo = base => p =>
    Math.sin(p[0] * 2.3 + p[2] * 1.7) +
        Math.sin(p[1] * 3.1 - p[0] * 1.3 + p[2] * 2.9) >
    0.7
        ? SAND
        : base;

export function buildTank() {
    const m = createMesh(23);

    /* lambung */
    m.part({ paint: camo(OLIVE) });
    const prof = [
        [-2.95, 0.75],
        [-2.75, 1.34],
        [1.7, 1.34],
        [3.15, 0.9],
        [2.6, 0.45],
        [-2.6, 0.45]
    ];
    m.plate(
        prof.map(([x, y]) => [x, y, 0]),
        2.1
    );
    /* jeruji dek mesin */
    m.part({ color: DARK });
    for (let i = 0; i < 7; i++)
        m.box([-2.55 + i * 0.17, 1.36, 0], [0.08, 0.03, 1.5]);
    m.part({ color: STEEL, mat: MAT.METAL });
    for (const z of [-0.55, 0.55])
        m.cyl([-2.85, 1.0, z], [-3.2, 1.0, z], 0.12, 0.13, 10);
    m.part({ color: [1, 0.85, 0.5], mat: MAT.GLOW });
    for (const z of [-0.75, 0.75])
        m.box([2.5, 1.11, z], [0.1, 0.09, 0.18], -0.3);
    m.part({ color: DARK });
    for (const z of [-0.75, 0.75])
        m.cyl([3.0, 0.78, z], [3.28, 0.78, z], 0.05, 0.05, 8);

    for (const s of [1, -1]) {
        const z = s * TREAD.z,
            out = [0, 0, s * 1.25];
        m.part({ color: OLIVE2, exp: [0, 0.55, s * 0.9] });
        m.box([-0.02, 1.22, z], [5.7, 0.07, 0.72]);
        m.box([2.98, 1.11, z], [0.5, 0.06, 0.72], -0.5);
        m.box([-3.0, 1.12, z], [0.42, 0.06, 0.72], 0.5);
        for (let i = 0; i < 5; i++) {
            m.part({
                paint: camo(i % 2 ? OLIVE : OLIVE2),
                exp: [(i - 2) * 0.22, 0.25, s * 2.1],
                group: 1
            });
            m.box([-2.16 + i * 1.08, 1.0, s * 1.77], [1.05, 0.4, 0.055]);
        }

        /* roda */
        const wheel = (x, y, r) => {
            const base = {
                anim: ANIM.WHEEL,
                pivot: [x, y, z],
                exp: out,
                group: 1
            };
            m.part({ color: RUBBER, mat: MAT.RUBBER, ...base });
            m.cyl([x, y, z - 0.2], [x, y, z + 0.2], r, r, 20);
            m.part({ color: STEEL, mat: MAT.METAL, ...base });
            m.cyl([x, y, z - 0.23], [x, y, z + 0.23], r * 0.58, r * 0.58, 14);
            m.part({ color: DARK, ...base });
            for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2;
                m.box(
                    [
                        x + Math.cos(a) * r * 0.34,
                        y + Math.sin(a) * r * 0.34,
                        z + s * 0.24
                    ],
                    [r * 0.34, 0.06, 0.03],
                    a
                );
            }
            m.cyl(
                [x, y, z + s * 0.22],
                [x, y, z + s * 0.3],
                r * 0.16,
                r * 0.12,
                8
            );
        };
        for (let i = 0; i < 5; i++) wheel(-1.56 + i * 0.78, 0.4, 0.37);
        wheel(-2.45, TREAD.y, 0.47);
        wheel(2.45, TREAD.y, 0.47);

        /* mata rantai: koordinat lokal, shader yang menempatkannya di lintasan */
        const N = 64;
        for (let i = 0; i < N; i++) {
            const base = {
                anim: ANIM.TREAD,
                pivot: [i / N, z, 0],
                exp: [0, -0.35, s * 1.6],
                group: 1
            };
            m.part({ color: STEEL, mat: MAT.METAL, ...base });
            m.box([0, 0, 0], [0.175, 0.055, 0.6]);
            m.part({ color: DARK, ...base });
            m.box([0, 0.045, 0], [0.06, 0.045, 0.64]);
        }
    }

    /* kubah */
    const T = {
        anim: ANIM.TURRET,
        pivot: TURRET_PIVOT,
        exp: [0, 1.9, 0],
        group: 2
    };
    m.part({ color: DARK, ...T });
    m.cyl([-0.25, 1.34, 0], [-0.25, 1.46, 0], 0.98, 0.98, 28);
    m.part({ paint: camo(OLIVE), ...T });
    const top = [
        [1.38, 0.34],
        [0.78, 0.96],
        [-1.2, 1.02],
        [-1.82, 0.72],
        [-1.82, -0.72],
        [-1.2, -1.02],
        [0.78, -0.96],
        [1.38, -0.34]
    ];
    m.frustum(
        top.map(([x, z]) => [x, 1.45, z]),
        top.map(([x, z]) => [x * 0.8 - 0.16, 2.05, z * 0.76])
    );
    m.part({ color: OLIVE2, ...T });
    m.box([-2.0, 1.7, 0], [0.42, 0.36, 1.25]);
    m.cyl([-0.55, 2.04, 0.4], [-0.55, 2.17, 0.4], 0.27, 0.25, 16);
    m.cyl([-0.6, 2.04, -0.42], [-0.6, 2.12, -0.42], 0.24, 0.22, 16);
    m.part({ color: [0.35, 0.75, 0.8], mat: MAT.GLASS, ...T });
    for (let k = 0; k < 5; k++) {
        const a = -1.2 + k * 0.6;
        m.box(
            [-0.55 + Math.cos(a) * 0.26, 2.14, 0.4 + Math.sin(a) * 0.26],
            [0.07, 0.06, 0.09]
        );
    }
    m.box([0.42, 2.13, -0.42], [0.24, 0.17, 0.3]);
    m.part({ color: STEEL, mat: MAT.METAL, ...T });
    m.cyl([-1.55, 2.0, 0.66], [-1.82, 3.75, 0.66], 0.014, 0.006, 5);
    m.cyl([-1.55, 2.0, -0.66], [-1.68, 3.0, -0.66], 0.012, 0.005, 5);
    m.part({ color: DARK, ...T });
    for (const s of [1, -1])
        for (let k = 0; k < 3; k++)
            m.cyl(
                [0.2 - k * 0.24, 1.82, s * 0.86],
                [0.34 - k * 0.24, 2.02, s * 1.06],
                0.07,
                0.07,
                8
            );

    /* laras */
    const B = {
        anim: ANIM.BARREL,
        pivot: TURRET_PIVOT,
        exp: [1.5, 1.9, 0],
        group: 3
    };
    m.part({ paint: camo(OLIVE2), ...B });
    m.box([1.3, 1.72, 0], [0.46, 0.44, 0.72]);
    m.part({ color: OLIVE, ...B });
    m.cyl([1.5, 1.72, 0], [4.42, 1.72, 0], 0.115, 0.105, 16);
    m.cyl([2.65, 1.72, 0], [3.2, 1.72, 0], 0.165, 0.165, 16);
    m.part({ color: STEEL, mat: MAT.METAL, ...B });
    m.cyl([4.42, 1.72, 0], [4.8, 1.72, 0], 0.155, 0.155, 12);

    return {
        ...m.finish(),
        scanAxis: [-1, 0, 0],
        scanRange: [-4.9, 3.3],
        anchors: [
            {
                p: [1.0, 0.55, 1.8],
                exp: [0, 0.25, 2.1],
                text: "Rantai dan roda",
                group: 1
            },
            {
                p: [-0.6, 2.2, 0],
                exp: [0, 1.9, 0],
                text: "Kubah putar",
                group: 2
            },
            {
                p: [3.9, 1.85, 0],
                exp: [1.5, 1.9, 0],
                text: "Meriam utama",
                group: 3
            },
            { p: [2.7, 1.05, -0.7], exp: [0, 0, 0], text: "Lambung", group: 0 }
        ]
    };
}
