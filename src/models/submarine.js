/* Kapal selam rekaan "KS-12 Hiu". Haluan ke arah +X. */
import { createMesh, MAT, ANIM } from "../lib/mesh.js";

const HULL = [0.11, 0.16, 0.19],
    HULL2 = [0.15, 0.21, 0.25],
    KEEL = [0.36, 0.09, 0.06],
    DARK = [0.02, 0.03, 0.04],
    BRONZE = [0.6, 0.43, 0.16],
    METAL = [0.3, 0.33, 0.35];

export const HATCHES = [-0.35, -0.75, -1.15, -1.55, -1.95];

export function buildSubmarine() {
    const m = createMesh(47);
    const hull = p => (p[1] < -0.22 ? KEEL : HULL);

    /* lambung tiga bagian */
    m.part({ paint: hull, exp: [-1.3, 0, 0] });
    m.lathe(
        [
            [-4.3, 0.03],
            [-3.8, 0.24],
            [-2.9, 0.53],
            [-1.9, 0.71]
        ],
        36
    );
    m.part({ paint: hull });
    m.lathe(
        [
            [-1.9, 0.71],
            [-1, 0.78],
            [0, 0.8],
            [1, 0.8],
            [1.8, 0.79]
        ],
        36
    );
    m.part({ paint: hull, exp: [1.3, 0, 0] });
    m.lathe(
        [
            [1.8, 0.79],
            [2.9, 0.74],
            [3.6, 0.58],
            [4.05, 0.34],
            [4.2, 0.004]
        ],
        36
    );
    m.part({ color: DARK, exp: [1.3, 0, 0] });
    for (const [y, z] of [
        [0.14, 0.2],
        [0.14, -0.2],
        [-0.14, 0.2],
        [-0.14, -0.2]
    ])
        m.cyl([3.9, y, z], [4.13, y, z], 0.085, 0.085, 12);
    m.part({ color: [0.6, 0.95, 1], mat: MAT.GLOW, exp: [1.3, 0, 0] });
    for (const s of [1, -1])
        for (let i = 0; i < 4; i++)
            m.box(
                [2.0 + i * 0.28, 0.05, s * (0.8 - i * 0.03)],
                [0.07, 0.05, 0.03]
            );

    /* menara */
    const S = { exp: [0, 1.5, 0], group: 1 };
    m.part({ color: HULL2, ...S });
    const ring = (y, cx, l, w) =>
        Array.from({ length: 26 }, (_, j) => {
            const t = (j / 26) * Math.PI * 2,
                c = Math.cos(t);
            return [
                cx + l * c,
                y,
                w * Math.sin(t) * (1 - 0.25 * Math.max(0, -c))
            ];
        });
    const rings = [
        ring(0.7, 0.8, 1.0, 0.27),
        ring(1.45, 0.83, 0.82, 0.22),
        ring(1.76, 0.85, 0.72, 0.18)
    ];
    m.surface(rings);
    for (let j = 1; j < 25; j++)
        m.tri([rings[2][0], rings[2][j], rings[2][j + 1]], null, [0, 1, 1]);
    m.part({ color: METAL, mat: MAT.METAL, ...S });
    m.cyl([1.05, 1.75, 0], [1.05, 2.6, 0], 0.032, 0.032, 8);
    m.cyl([1.05, 2.6, 0], [1.2, 2.6, 0], 0.05, 0.05, 8);
    m.cyl([0.75, 1.75, 0], [0.75, 2.35, 0], 0.045, 0.035, 8);
    m.cyl([0.45, 1.75, 0], [0.45, 2.1, 0], 0.08, 0.06, 8);
    m.part({ color: [1, 0.2, 0.1], mat: MAT.GLOW, ...S });
    m.box([0.2, 1.79, 0], [0.09, 0.05, 0.09]);
    for (const s of [1, -1]) {
        m.part({ color: HULL, exp: [0, 1.5, s * 0.8], group: 1 });
        m.plate(
            [
                [1.2, 1.25, s * 0.2],
                [0.8, 1.25, s * 1.05],
                [0.42, 1.25, s * 1.05],
                [0.45, 1.25, s * 0.2]
            ],
            0.05
        );
    }

    /* sirip buritan */
    for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        const P = (x, r) => [x, Math.cos(a) * r, Math.sin(a) * r];
        m.part({
            color: HULL2,
            exp: [-1.3, Math.cos(a) * 1.0, Math.sin(a) * 1.0],
            group: 3
        });
        m.plate(
            [P(-2.85, 0.45), P(-3.5, 1.3), P(-3.95, 1.3), P(-3.85, 0.2)],
            0.07
        );
    }

    /* baling-baling */
    const P = {
        anim: ANIM.PROP,
        pivot: [-4.45, 0, 0],
        exp: [-2.5, 0, 0],
        group: 2
    };
    m.part({ color: BRONZE, mat: MAT.METAL, ...P });
    m.lathe(
        [
            [-4.7, 0.004],
            [-4.55, 0.11],
            [-4.28, 0.12]
        ],
        16
    );
    for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const Q = (x, r, da) => [x, Math.cos(a + da) * r, Math.sin(a + da) * r];
        m.plate(
            [
                Q(-4.38, 0.1, -0.12),
                Q(-4.45, 0.72, 0.1),
                Q(-4.56, 0.7, 0.48),
                Q(-4.52, 0.1, 0.28)
            ],
            0.025
        );
    }

    /* palka peluncur */
    HATCHES.forEach(x => {
        m.part({ color: DARK, group: 4 });
        m.cyl([x, 0.74, 0], [x, 0.806, 0], 0.165, 0.165, 18);
        m.part({
            color: HULL2,
            anim: ANIM.HATCH,
            pivot: [x - 0.18, 0.82, 0],
            exp: [0, 1.0, 0],
            group: 4
        });
        m.cyl([x, 0.812, 0], [x, 0.855, 0], 0.175, 0.175, 18);
    });
    m.part({ color: METAL, mat: MAT.METAL });
    m.box([-1.15, 0.8, 0.27], [2.1, 0.03, 0.05]);
    m.box([-1.15, 0.8, -0.27], [2.1, 0.03, 0.05]);

    return {
        ...m.finish(),
        scanAxis: [-1, 0, 0],
        scanRange: [-4.3, 4.8],
        anchors: [
            {
                p: [0.8, 1.85, 0],
                exp: [0, 1.5, 0],
                text: "Menara dan periskop",
                group: 1
            },
            {
                p: [-4.5, 0.6, 0],
                exp: [-2.5, 0, 0],
                text: "Baling-baling senyap",
                group: 2
            },
            {
                p: [-3.7, -1.3, 0],
                exp: [-1.3, -1.0, 0],
                text: "Sirip kemudi",
                group: 3
            },
            {
                p: [-1.55, 0.9, 0],
                exp: [0, 1.0, 0],
                text: "Palka peluncur",
                group: 4
            }
        ]
    };
}
