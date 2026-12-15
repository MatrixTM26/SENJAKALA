/* Rudal rekaan "RD-4 Kilat". Hidung ke arah +X. */
import { createMesh, MAT } from "../lib/mesh.js";

const BODY = [0.62, 0.66, 0.7],
    MOTOR = [0.33, 0.36, 0.41],
    DARK = [0.07, 0.07, 0.08],
    RED = [0.75, 0.1, 0.05],
    YELLOW = [0.95, 0.65, 0.08],
    METAL = [0.36, 0.33, 0.3];

export function buildMissile() {
    const m = createMesh(31);
    const tube = (x0, x1, r, color, exp, group, mat = 0) => {
        m.part({ color, exp: [exp, 0, 0], group, mat });
        m.cyl([x0, 0, 0], [x1, 0, 0], r, r, 28);
    };

    m.part({
        color: [0.18, 0.42, 0.55],
        mat: MAT.GLASS,
        exp: [1.9, 0, 0],
        group: 1
    });
    m.lathe(
        [
            [2.55, 0.3],
            [2.82, 0.265],
            [3.05, 0.19],
            [3.2, 0.1],
            [3.27, 0.004]
        ],
        28
    );
    tube(1.7, 2.55, 0.3, BODY, 1.1, 1);
    tube(1.72, 1.86, 0.308, YELLOW, 1.1, 1);
    tube(-0.3, 1.7, 0.3, BODY, 0, 2);
    tube(0.3, 0.46, 0.308, RED, 0, 2);
    tube(1.5, 1.56, 0.308, DARK, 0, 2);
    tube(-2.5, -0.3, 0.3, MOTOR, -1.2, 4);
    tube(-0.62, -0.48, 0.308, YELLOW, -1.2, 4);
    m.part({ color: METAL, mat: MAT.METAL, exp: [-2.2, 0, 0], group: 4 });
    m.cyl([-2.5, 0, 0], [-2.8, 0, 0], 0.22, 0.27, 20, false);
    m.part({
        color: [1, 0.5, 0.15],
        mat: MAT.GLOW,
        exp: [-2.2, 0, 0],
        group: 4
    });
    m.cyl([-2.54, 0, 0], [-2.57, 0, 0], 0.2, 0.2, 18);
    m.part({ color: DARK, group: 2 });
    m.box([0.2, 0.31, 0], [2.4, 0.04, 0.09]);

    /* sirip */
    for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + Math.PI / 4;
        const P = (x, r, off = 0) => [
            x + off,
            Math.cos(a) * r,
            Math.sin(a) * r
        ];
        const radial = d => [0, Math.cos(a) * d, Math.sin(a) * d];
        m.part({
            color: DARK,
            exp: [1.1 + 0, radial(0.9)[1], radial(0.9)[2]],
            group: 3
        });
        m.plate(
            [P(1.98, 0.29), P(1.62, 0.72), P(1.42, 0.72), P(1.4, 0.29)],
            0.035
        );
        m.part({
            color: BODY,
            exp: [-1.2, radial(1.05)[1], radial(1.05)[2]],
            group: 3
        });
        m.plate(
            [P(-1.35, 0.29), P(-2.1, 1.02), P(-2.5, 1.02), P(-2.45, 0.29)],
            0.045
        );
        m.part({
            color: RED,
            exp: [-1.2, radial(1.05)[1], radial(1.05)[2]],
            group: 3
        });
        m.plate(
            [P(-2.1, 1.02), P(-2.2, 1.12), P(-2.52, 1.12), P(-2.5, 1.02)],
            0.055
        );
    }

    return {
        ...m.finish(),
        scanAxis: [-1, 0, 0],
        scanRange: [-3.3, 2.8],
        anchors: [
            {
                p: [3.05, 0.22, 0],
                exp: [1.9, 0, 0],
                text: "Pencari sasaran",
                group: 1
            },
            {
                p: [0.8, 0.34, 0],
                exp: [0, 0, 0],
                text: "Badan tengah",
                group: 2
            },
            {
                p: [-2.3, 0.75, 0.75],
                exp: [-1.2, 0.74, 0.74],
                text: "Sirip kendali",
                group: 3
            },
            {
                p: [-1.4, -0.3, 0],
                exp: [-1.2, 0, 0],
                text: "Motor roket",
                group: 4
            }
        ]
    };
}
