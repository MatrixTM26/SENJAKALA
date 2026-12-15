/* Jet tempur rekaan "AL-7 Alap-alap". Hidung ke arah +X. */
import { createMesh, MAT, ANIM } from "../lib/mesh.js";

const HULL = [0.3, 0.35, 0.41],
    HULL2 = [0.19, 0.23, 0.28],
    DARK = [0.04, 0.05, 0.06],
    METAL = [0.34, 0.31, 0.29],
    RED = [0.7, 0.1, 0.07],
    WHITE = [0.78, 0.8, 0.83];

/* posisi awal rudal sayap: [nomor urut, z] */
export const STORES = [
    [0, 1.65],
    [1, 2.4]
];

export function buildJet() {
    const m = createMesh(11);

    /* badan */
    m.part({ color: HULL, group: 0 });
    m.loft(
        [
            [-3.3, 0.68, 0.2],
            [-2.9, 0.82, 0.24],
            [-2, 0.95, 0.28],
            [-0.8, 0.98, 0.31],
            [0.4, 0.82, 0.34],
            [1.3, 0.52, 0.36, 0.03],
            [2.1, 0.36, 0.32, 0.05]
        ],
        28,
        2.6
    );
    m.part({ color: HULL2, exp: [1.5, 0, 0] });
    m.loft(
        [
            [2.1, 0.36, 0.32, 0.05],
            [2.9, 0.24, 0.22, 0.04],
            [3.5, 0.12, 0.11, 0.03],
            [3.98, 0.012, 0.012, 0.02]
        ],
        28,
        2.4
    );
    m.part({ color: METAL, mat: MAT.METAL, exp: [2.1, 0, 0] });
    m.cyl([3.9, 0.02, 0], [4.45, 0.02, 0], 0.022, 0.006, 6);

    /* kanopi dan punggung */
    m.part({
        color: [0.85, 0.5, 0.12],
        mat: MAT.GLASS,
        exp: [0, 1.35, 0],
        group: 1
    });
    m.sphere([1.5, 0.3, 0], 0.92, 0.34, 0.25, 22, 8, 0);
    m.part({ color: HULL, exp: [0, 0.7, 0] });
    m.loft(
        [
            [-1.8, 0.07, 0.05, 0.27],
            [-0.4, 0.24, 0.15, 0.31],
            [0.72, 0.22, 0.17, 0.33]
        ],
        14
    );

    for (const s of [1, -1]) {
        /* saluran udara */
        m.part({ color: HULL2, exp: [0, -0.75, s * 0.8] });
        m.loft(
            [
                [-1.1, 0.3, 0.2, -0.12, s * 0.62],
                [0.3, 0.29, 0.25, -0.17, s * 0.66],
                [1.25, 0.21, 0.21, -0.16, s * 0.63]
            ],
            16,
            4
        );
        m.part({ color: DARK, exp: [0, -0.75, s * 0.8] });
        m.box([1.26, -0.16, s * 0.63], [0.02, 0.32, 0.32]);

        /* sayap */
        const W = { exp: [0, 0, s * 1.7], group: 2 };
        m.part({ color: HULL, ...W });
        m.plate(
            [
                [1.05, 0, s * 0.75],
                [-1.35, -0.02, s * 3.35],
                [-2.05, -0.02, s * 3.35],
                [-1.95, 0, s * 0.8]
            ],
            0.09
        );
        m.part({ color: HULL2, ...W });
        m.plate(
            [
                [1.06, 0, s * 0.76],
                [-1.34, -0.02, s * 3.36],
                [-1.5, -0.02, s * 3.36],
                [0.8, 0, s * 0.76]
            ],
            0.11
        );
        m.plate(
            [
                [-1.55, 0, s * 1.0],
                [-1.72, -0.02, s * 2.6],
                [-2.02, -0.02, s * 2.6],
                [-1.93, 0, s * 1.0]
            ],
            0.11
        );
        m.part({ color: RED, ...W });
        m.plate(
            [
                [-0.85, 0.056, s * 1.65],
                [-1.4, 0.056, s * 2.1],
                [-1.4, 0.056, s * 1.25]
            ],
            0.012
        );
        m.part({ color: WHITE, ...W });
        m.cyl([-2.3, -0.02, s * 3.4], [-0.95, -0.02, s * 3.4], 0.065, 0.065, 8);
        m.cyl([-0.95, -0.02, s * 3.4], [-0.6, -0.02, s * 3.4], 0.065, 0.004, 8);

        /* ekor datar */
        m.part({ color: HULL2, exp: [-0.9, 0, s * 1.15], group: 4 });
        m.plate(
            [
                [-2.35, -0.03, s * 0.78],
                [-3.35, -0.03, s * 1.95],
                [-3.82, -0.03, s * 1.95],
                [-3.38, -0.03, s * 0.72]
            ],
            0.07
        );

        /* sirip tegak miring */
        const t = (x, y) => [x, y, s * (0.52 + (y - 0.2) * 0.34)];
        m.part({ color: HULL, exp: [-0.5, 1.25, s * 0.55], group: 4 });
        m.plate(
            [t(-1.6, 0.2), t(-2.72, 1.42), t(-3.3, 1.42), t(-3.15, 0.2)],
            0.07
        );
        m.part({ color: RED, exp: [-0.5, 1.25, s * 0.55], group: 4 });
        m.plate(
            [t(-2.72, 1.42), t(-2.88, 1.6), t(-3.34, 1.6), t(-3.3, 1.42)],
            0.085
        );

        /* mesin */
        const E = { exp: [-1.6, 0, s * 0.25], group: 3 };
        m.part({ color: HULL2, ...E });
        m.cyl([-2.8, 0, s * 0.36], [-3.36, 0, s * 0.36], 0.31, 0.3, 18);
        m.part({ color: METAL, mat: MAT.METAL, ...E });
        m.cyl(
            [-3.36, 0, s * 0.36],
            [-3.76, 0, s * 0.36],
            0.29,
            0.215,
            14,
            false
        );
        m.part({ color: [1, 0.45, 0.12], mat: MAT.GLOW, ...E });
        m.cyl([-3.4, 0, s * 0.36], [-3.44, 0, s * 0.36], 0.21, 0.21, 16);

        /* gantungan dan rudal */
        STORES.forEach(([k, z]) => {
            m.part({ color: DARK, exp: [0, -0.55, s * z * 0.5] });
            m.box([-0.95, -0.11, s * z], [0.6, 0.14, 0.05]);
            const P = {
                anim: ANIM.STORE,
                pivot: [k, s, 0],
                exp: [0, -1.1, s * z * 0.5]
            };
            m.part({ color: WHITE, ...P });
            m.cyl(
                [-1.55, -0.24, s * z],
                [-0.3, -0.24, s * z],
                0.072,
                0.072,
                10
            );
            m.part({ color: DARK, ...P });
            m.cyl(
                [-0.3, -0.24, s * z],
                [-0.02, -0.24, s * z],
                0.072,
                0.004,
                10
            );
            m.plate(
                [
                    [-1.55, -0.24, s * z - 0.2],
                    [-1.55, -0.24, s * z + 0.2],
                    [-1.25, -0.24, s * z + 0.07],
                    [-1.25, -0.24, s * z - 0.07]
                ],
                0.015
            );
            m.plate(
                [
                    [-1.55, -0.44, s * z],
                    [-1.55, -0.04, s * z],
                    [-1.25, -0.17, s * z],
                    [-1.25, -0.31, s * z]
                ],
                0.015
            );
        });
    }

    return {
        ...m.finish(),
        scanAxis: [-1, 0, 0],
        scanRange: [-4.5, 4.0],
        anchors: [
            { p: [1.5, 0.66, 0], exp: [0, 1.35, 0], text: "Kanopi", group: 1 },
            {
                p: [-1.3, 0.05, -2.4],
                exp: [0, 0, -1.7],
                text: "Sayap delta",
                group: 2
            },
            {
                p: [-3.6, 0.2, 0.36],
                exp: [-1.6, 0, 0.25],
                text: "Mesin kembar",
                group: 3
            },
            {
                p: [-3.0, 1.55, 0.95],
                exp: [-0.5, 1.25, 0.55],
                text: "Sirip ekor",
                group: 4
            }
        ]
    };
}
