/* Properti adegan: silo peluncuran dan drone sasaran latih */
import { createMesh, MAT, ANIM } from "../lib/mesh.js";

const CONCRETE = [0.23, 0.23, 0.22],
    DARK = [0.05, 0.05, 0.05],
    YELLOW = [0.85, 0.6, 0.05],
    STEEL = [0.19, 0.2, 0.22];

/* permukaan tanah silo ada di y = 0 */
export function buildSilo() {
    const m = createMesh(71);
    m.part({ color: CONCRETE });
    m.lathe(
        [
            [-0.2, 1.75],
            [0.1, 1.7],
            [0.1, 1.22],
            [-0.05, 1.18]
        ],
        40,
        "y"
    );
    m.part({ color: DARK });
    m.lathe(
        [
            [-0.05, 1.18],
            [-3.6, 1.12]
        ],
        40,
        "y"
    );
    m.part({
        paint: p =>
            Math.floor((Math.atan2(p[2], p[0]) + Math.PI) * 4) % 2
                ? YELLOW
                : DARK
    });
    m.lathe(
        [
            [0.11, 1.38],
            [0.11, 1.52]
        ],
        56,
        "y"
    );
    for (const s of [1, -1]) {
        const D = { anim: ANIM.DOOR, pivot: [s, 0, 0] };
        for (let i = 0; i < 10; i++) {
            const z = -0.99 + i * 0.22,
                half = Math.sqrt(Math.max(0.02, 1.15 * 1.15 - z * z));
            m.part({
                color: i % 2 ? STEEL : [0.25, 0.26, 0.28],
                mat: MAT.METAL,
                ...D
            });
            m.box([(s * half) / 2, 0.08, z], [half, 0.12, 0.215]);
        }
        m.part({ color: YELLOW, ...D });
        m.box([s * 0.06, 0.15, 0], [0.09, 0.04, 2.05]);
    }
    for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2 + Math.PI / 4,
            x = Math.cos(a) * 2.6,
            z = Math.sin(a) * 2.6;
        m.part({ color: STEEL, mat: MAT.METAL });
        m.cyl([x, 0, z], [x, 1.5, z], 0.05, 0.03, 8);
        m.part({ color: [1, 0.25, 0.1], mat: MAT.GLOW });
        m.sphere([x, 1.56, z], 0.08, 0.08, 0.08, 8, 6);
    }
    return {
        ...m.finish(),
        scanAxis: [0, 1, 0],
        scanRange: [-4, 2],
        anchors: []
    };
}

export function buildDrone() {
    const m = createMesh(83);
    const V = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 1],
        [0, 0, -1]
    ].map(v => v.map(c => c * 0.9));
    const E = [
        [0, 2],
        [0, 3],
        [0, 4],
        [0, 5],
        [1, 2],
        [1, 3],
        [1, 4],
        [1, 5],
        [2, 4],
        [4, 3],
        [3, 5],
        [5, 2]
    ];
    m.part({ color: [1, 0.25, 0.15], mat: MAT.GLOW });
    E.forEach(([a, b]) => m.cyl(V[a], V[b], 0.028, 0.028, 6, false));
    m.part({ color: STEEL, mat: MAT.METAL });
    m.sphere([0, 0, 0], 0.3, 0.3, 0.3, 16, 10);
    return {
        ...m.finish(),
        scanAxis: [-1, 0, 0],
        scanRange: [-1, 1],
        anchors: []
    };
}
