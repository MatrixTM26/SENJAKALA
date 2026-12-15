/* Rudal balistik antarbenua rekaan "LX-1 Lintas". Tegak sepanjang +Y. */
import { createMesh, MAT, ANIM } from "../lib/mesh.js";

const WHITE = [0.74, 0.76, 0.78],
    BLACK = [0.05, 0.05, 0.06],
    GREY = [0.45, 0.48, 0.52],
    RED = [0.72, 0.09, 0.05],
    METAL = [0.32, 0.29, 0.27];

export function buildICBM() {
    const m = createMesh(59);
    const tube = (y0, y1, r0, r1, segs = 32) =>
        m.cyl([0, y0, 0], [0, y1, 0], r0, r1, segs);
    const checker = p =>
        p[1] > -2.05 && p[1] < -1.35 && (p[0] > 0 !== p[2] > 0) !== p[1] > -1.7
            ? BLACK
            : WHITE;

    /* tingkat 1 */
    const S1 = { anim: ANIM.STAGE1, exp: [0, -1.5, 0], group: 1 };
    m.part({ paint: checker, ...S1 });
    /* dipotong per pita supaya pola kotak-kotak tajam */
    [-3.7, -2.75, -2.05, -1.7, -1.35, -0.7].reduce((a, b) => {
        tube(a, b, 0.58, 0.58);
        return b;
    });
    m.part({ color: BLACK, ...S1 });
    tube(-0.7, -0.45, 0.585, 0.51);
    tube(-3.78, -3.7, 0.6, 0.6);
    m.part({ color: METAL, mat: MAT.METAL, ...S1 });
    for (const [x, z] of [
        [0.27, 0.27],
        [-0.27, 0.27],
        [0.27, -0.27],
        [-0.27, -0.27]
    ])
        m.cyl([x, -3.75, z], [x, -4.12, z], 0.11, 0.19, 14, false);
    for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        const P = (r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
        m.part({ color: GREY, ...S1 });
        m.plate(
            [P(0.56, -2.95), P(1.02, -3.6), P(1.02, -3.82), P(0.56, -3.75)],
            0.05
        );
    }

    /* tingkat 2 */
    const S2 = { anim: ANIM.STAGE2, exp: [0, -0.35, 0], group: 2 };
    m.part({ color: METAL, mat: MAT.METAL, ...S2 });
    m.cyl([0, -0.45, 0], [0, -0.78, 0], 0.18, 0.3, 16, false);
    m.part({ color: GREY, ...S2 });
    tube(-0.45, 0.85, 0.5, 0.5);
    m.part({ color: RED, ...S2 });
    tube(0.85, 1.05, 0.508, 0.508);
    m.part({ color: GREY, ...S2 });
    tube(1.05, 1.35, 0.5, 0.5);
    m.part({ color: BLACK, ...S2 });
    tube(1.35, 1.55, 0.505, 0.43);

    /* tingkat 3 */
    const S3 = { exp: [0, 0.55, 0], group: 3 };
    m.part({ color: METAL, mat: MAT.METAL, ...S3 });
    m.cyl([0, 1.55, 0], [0, 1.27, 0], 0.14, 0.24, 14, false);
    m.part({ color: WHITE, ...S3 });
    tube(1.55, 2.6, 0.42, 0.42);
    m.part({ color: RED, ...S3 });
    tube(2.3, 2.4, 0.428, 0.428);
    m.part({ color: BLACK, ...S3 });
    for (let k = 0; k < 4; k++)
        m.box(
            [
                Math.cos((k * Math.PI) / 2) * 0.42,
                1.85,
                Math.sin((k * Math.PI) / 2) * 0.42
            ],
            [0.09, 0.26, 0.09]
        );

    /* kerucut hidung: dua belahan yang bisa terbuka */
    const nose = [
        [2.6, 0.425],
        [3.05, 0.375],
        [3.55, 0.26],
        [3.95, 0.12],
        [4.14, 0.004]
    ];
    for (const s of [1, -1]) {
        m.part({
            color: s > 0 ? WHITE : [0.68, 0.7, 0.73],
            anim: ANIM.FAIRING,
            pivot: [s, 0, 0],
            exp: [s * 0.55, 1.6, 0],
            group: 4
        });
        m.lathe(
            nose,
            16,
            "y",
            [0, 0, 0],
            s > 0 ? -Math.PI / 2 : Math.PI / 2,
            s > 0 ? Math.PI / 2 : Math.PI * 1.5
        );
    }
    m.part({
        color: [0.14, 0.14, 0.16],
        mat: MAT.METAL,
        exp: [0, 0.9, 0],
        group: 4
    });
    tube(2.6, 2.72, 0.3, 0.3, 20);
    m.cyl([0, 2.72, 0], [0, 3.55, 0], 0.24, 0.02, 20);

    return {
        ...m.finish(),
        scanAxis: [0, 1, 0],
        scanRange: [-4.2, 4.2],
        anchors: [
            {
                p: [0.6, -2.4, 0],
                exp: [0, -1.5, 0],
                text: "Tingkat satu",
                group: 1
            },
            {
                p: [0.52, 0.4, 0],
                exp: [0, -0.35, 0],
                text: "Tingkat dua",
                group: 2
            },
            {
                p: [0.44, 2.0, 0],
                exp: [0, 0.55, 0],
                text: "Tingkat tiga",
                group: 3
            },
            {
                p: [0.2, 3.8, 0],
                exp: [0.55, 1.6, 0],
                text: "Kerucut hidung",
                group: 4
            }
        ]
    };
}
