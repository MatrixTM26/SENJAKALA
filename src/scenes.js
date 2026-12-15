/* Koreografi: tiap bab adalah fungsi (progres 0..1) -> keadaan adegan.
   blend() merangkai dua bab: kendaraan lama pecah, kawanan titik berubah bentuk, kendaraan baru dipindai. */
import { clamp, lerp, smooth, seg, bump, M4 } from "./lib/math.js";
import { HATCHES } from "./models/submarine.js";
import { MUZZLE, TURRET_PIVOT } from "./models/tank.js";

export const hex = h =>
    [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const fmtID = new Intl.NumberFormat("id-ID");
const num = (v, d = 0) =>
    d ? v.toFixed(d).replace(".", ",") : fmtID.format(Math.round(v));
const mix3 = (a, b, t) => [
    lerp(a[0], b[0], t),
    lerp(a[1], b[1], t),
    lerp(a[2], b[2], t)
];
const norm = v => {
    const l = Math.hypot(...v);
    return v.map(c => c / l);
};

/* 0 ruang, 1 langit, 2 gurun, 3 malam, 4 laut, 5 antariksa, 6 ledakan */
const LIGHTS = [
    {
        sun: norm([0.4, 0.85, 0.35]),
        sunCol: [0.8, 0.92, 0.86],
        sky: [0.24, 0.34, 0.31],
        gnd: [0.05, 0.08, 0.07]
    },
    {
        sun: norm([-0.3, 0.7, 0.65]),
        sunCol: [1.05, 0.88, 0.72],
        sky: [0.3, 0.46, 0.72],
        gnd: [0.36, 0.25, 0.22]
    },
    {
        sun: norm([-0.45, 0.55, 0.7]),
        sunCol: [1.2, 0.8, 0.48],
        sky: [0.34, 0.27, 0.36],
        gnd: [0.24, 0.15, 0.09]
    },
    {
        sun: norm([-0.3, 0.6, 0.75]),
        sunCol: [0.66, 0.74, 1.0],
        sky: [0.14, 0.17, 0.32],
        gnd: [0.05, 0.045, 0.07]
    },
    {
        sun: norm([0.15, 0.95, 0.3]),
        sunCol: [0.55, 1.0, 1.05],
        sky: [0.13, 0.4, 0.47],
        gnd: [0.02, 0.07, 0.1]
    },
    {
        sun: norm([-0.6, 0.5, 0.62]),
        sunCol: [1.1, 1.04, 0.98],
        sky: [0.13, 0.17, 0.32],
        gnd: [0.09, 0.11, 0.2]
    },
    {
        sun: norm([0, 0.3, 0.95]),
        sunCol: [1.2, 0.6, 0.25],
        sky: [0.22, 0.11, 0.08],
        gnd: [0.09, 0.04, 0.03]
    }
];

const U0 = {
    explode: 0,
    shatter: 0,
    turret: 0,
    recoil: 0,
    wheel: 0,
    tread: 0,
    prop: 0,
    stage1: 0,
    stage2: 0,
    hatch: 0,
    store: 0,
    door: 0,
    fairing: 0,
    holo: 0,
    scan: 1,
    clipY: -1e4,
    focus: -9,
    focusAmt: 0,
    glow: 1,
    heat: 0
};
const actor = (
    model,
    pos = [0, 0, 0],
    rot = [0, 0, 0],
    s = 1,
    u = {},
    key = model
) => ({ key, model, pos, rot, s, u: { ...U0, ...u } });
export const matrixOf = a => M4.compose(a.pos, a.rot, a.s);

const FX0 = { flash: 0, shock: 0, glitch: 0, ab: 0, water: 0, waterA: 0 };
const base = (skyId, accent) => ({
    cam: null,
    shake: 0,
    actors: [],
    main: null,
    sky: { id: skyId, depth: 0, alt: 0, glow: 0 },
    light: LIGHTS[skyId],
    ground: null,
    lines: [],
    emitters: [],
    cloud: null,
    fx: { ...FX0 },
    accent: hex(accent),
    hud: [],
    lock: null,
    swarm: null,
    speed: 0,
    travel: 1,
    audio: [300, 0.05, 55],
    vision: 0
});
const ground = o => ({
    alpha: 1,
    y: 0,
    amp: 0,
    scroll: 0,
    size: 30,
    base: [0.02, 0.04, 0.04],
    line: [0.2, 0.5, 0.4],
    fog: [0.02, 0.05, 0.05],
    fill: 1,
    polar: 0,
    shockR: 0,
    shockI: 0,
    grid: 0.3,
    hole: 0,
    contour: 0,
    ...o
});
const emit = o => ({
    o: [0, 0, 0],
    d: [0, 0, 0],
    speed: 0,
    spread: 0,
    life: 1,
    s0: 0.3,
    s1: 0.1,
    c0: [1, 1, 1],
    c1: [1, 0.6, 0.2],
    c2: [0.4, 0.1, 0.05],
    count: 200,
    amt: 1,
    ...o
});

/* interpolasi bingkai kunci kamera */
const CAM = {
    yaw: 0,
    pitch: 0.2,
    dist: 16,
    tx: 0,
    ty: 0,
    tz: 0,
    side: 1,
    my: 0.34
};
function track(frames) {
    let s = { ...CAM };
    const keys = frames.map(([at, patch]) => ({
        at,
        s: (s = { ...s, ...patch })
    }));
    return p => {
        let i = 0;
        while (i < keys.length - 1 && p >= keys[i + 1].at) i++;
        const a = keys[i],
            b = keys[Math.min(i + 1, keys.length - 1)],
            t = smooth(b.at > a.at ? (p - a.at) / (b.at - a.at) : 0);
        const out = {};
        for (const k in CAM) out[k] = lerp(a.s[k], b.s[k], t);
        return out;
    };
}

/* titik jangkar label di dunia, mengikuti pose dan urai */
function lockOn(ctx, a, idx, alpha) {
    if (alpha <= 0.01) return null;
    const m = matrixOf(a),
        ex = smooth(a.u.explode);
    return {
        alpha,
        points: ctx.models[a.model].anchors.map((n, i) => ({
            p: M4.apply(m, [
                n.p[0] + n.exp[0] * ex,
                n.p[1] + n.exp[1] * ex,
                n.p[2] + n.exp[2] * ex
            ]),
            on: i === idx,
            text: n.text,
            group: n.group
        }))
    };
}
function anatomy(ctx, scene, a, p, from, to) {
    if (p <= from || p >= to) return;
    const n = 4,
        k = clamp(Math.floor(((p - from) / (to - from)) * n), 0, n - 1);
    const alpha = seg(p, from, from + 0.02) * (1 - seg(p, to - 0.02, to));
    scene.lock = lockOn(ctx, a, k, alpha);
    a.u.focus = ctx.models[a.model].anchors[k].group;
    a.u.focusAmt = alpha;
}
function flame(m, local, dir, o) {
    return emit({
        o: M4.apply(m, local),
        d: M4.dir(m, dir),
        c0: [1, 0.95, 0.8],
        c1: [1, 0.52, 0.12],
        c2: [0.45, 0.08, 0.35],
        ...o
    });
}

/* ---------------- 0. pengarahan: meja hologram ---------------- */
function hero(p, ctx) {
    const t = ctx.time,
        s = base(0, "#b6f36a"),
        holo = { holo: 1 };
    s.cam = {
        ...CAM,
        yaw: 0.3 + Math.sin(t * 0.17) * 0.3,
        pitch: 0.5,
        dist: 19,
        ty: -0.2,
        side: 1,
        my: 0.42
    };
    s.main = "jet";
    s.actors = [
        actor(
            "jet",
            [0, 1.7 + Math.sin(t * 1.1) * 0.12, 0],
            [t * 0.28 - 0.5, 0.04, Math.sin(t * 0.8) * 0.08],
            0.62,
            holo
        ),
        actor("tank", [-3.7, -1.15, 2.3], [0.5, 0, 0], 0.45, {
            ...holo,
            turret: Math.sin(t * 0.5) * 0.8
        }),
        actor("sub", [3.7, -0.5, 2.4], [2.5, 0, 0], 0.42, {
            ...holo,
            prop: t * 3
        }),
        actor("missile", [-3.5, 0.5, -2.6], [-0.4, 0.55, t], 0.55, holo),
        actor("icbm", [3.3, 0.55, -2.8], [t * 0.4, 0, 0], 0.42, holo)
    ];
    s.ground = ground({
        y: -1.8,
        size: 10,
        polar: 1,
        fill: 0,
        base: [0.02, 0.07, 0.05],
        line: [0.35, 0.75, 0.35],
        grid: 0.5,
        fog: [0, 0, 0]
    });
    s.hud = [
        ["STATUS", "SIAGA"],
        ["UNIT", "5 / 5"]
    ];
    s.travel = 0.3;
    s.audio = [240, 0.04, 55];
    return s;
}

/* ---------------- 1. udara: jet tempur ---------------- */
const udaraCam = track([
    [0, { yaw: 0.5, pitch: 0.16, dist: 15.5, side: 1, my: 0.38 }],
    [0.18, { yaw: 0.12, pitch: 0.08, dist: 14 }],
    [0.42, { yaw: -1.0, pitch: 0.22, dist: 15 }],
    [0.54, { yaw: -0.4, pitch: 0.62, dist: 21 }],
    [0.74, { yaw: 0.2, pitch: 0.48, dist: 21 }],
    [0.86, { yaw: -1.12, pitch: 0.2, dist: 15 }],
    [1, { yaw: -1.2, pitch: 0.17, dist: 17 }]
]);
function udara(p, ctx) {
    const t = ctx.time,
        s = base(1, "#7fd8ff");
    s.cam = udaraCam(p);
    const roll = Math.PI * 2 * seg(p, 0.2, 0.42) + Math.sin(t * 0.7) * 0.06;
    const explode = seg(p, 0.5, 0.58) - seg(p, 0.72, 0.8),
        store = clamp((p - 0.84) / 0.16);
    const a = actor(
        "jet",
        [0, Math.sin(t * 1.3) * 0.1, 0],
        [0, Math.sin(t * 0.9) * 0.025, roll],
        1,
        { explode, store }
    );
    s.actors = [a];
    s.main = "jet";
    const m = matrixOf(a),
        ex = smooth(explode),
        burner = (0.45 + 0.55 * seg(p, 0.13, 0.24)) * (1 - explode * 0.85);
    for (const side of [1, -1]) {
        s.emitters.push(
            flame(
                m,
                [-3.72 - 1.6 * ex, 0, side * (0.36 + 0.25 * ex)],
                [-1, 0, 0],
                {
                    speed: 11,
                    spread: 0.22,
                    life: 0.2,
                    s0: 0.5,
                    s1: 0.1,
                    count: 260,
                    amt: burner
                }
            )
        );
        s.emitters.push(
            flame(m, [-2.3, -0.02, side * (3.42 + 1.7 * ex)], [-1, 0, 0], {
                speed: 17,
                spread: 0.03,
                life: 0.9,
                s0: 0.09,
                s1: 0.2,
                count: 200,
                amt: 0.28 * (1 - explode),
                c0: [0.9, 0.95, 1],
                c1: [0.6, 0.7, 0.85],
                c2: [0.3, 0.4, 0.6]
            })
        );
        for (const [k, z] of [
            [0, 1.65],
            [1, 2.4]
        ]) {
            const q = clamp(store * 1.5 - k * 0.28);
            if (q <= 0.02) continue;
            const at = [
                -1.6 + q * q * 24,
                -0.24 - Math.min(q * 6, 1) * 0.3,
                side * z
            ];
            s.emitters.push(
                flame(m, at, [-1, 0, 0], {
                    speed: 7,
                    spread: 0.18,
                    life: 0.18,
                    s0: 0.45,
                    s1: 0.1,
                    count: 90
                })
            );
            s.emitters.push(
                flame(m, at, [-1, 0, 0], {
                    speed: 9,
                    spread: 0.25,
                    life: 0.9,
                    s0: 0.15,
                    s1: 0.8,
                    count: 150,
                    amt: 0.4 * clamp(q * 4),
                    smoke: 0.5,
                    c0: [0.85, 0.82, 0.82],
                    c1: [0.55, 0.55, 0.62],
                    c2: [0.25, 0.28, 0.38]
                })
            );
        }
    }
    anatomy(ctx, s, a, p, 0.54, 0.74);
    s.fx.ab = seg(p, 0.13, 0.24) * 0.5 - explode * 0.4;
    s.hud = [
        ["KECEPATAN", "MACH " + num(0.82 + p * 1.38, 2)],
        ["KETINGGIAN", num(9000 + p * 6400) + " m"]
    ];
    s.travel = 3 + 9 * seg(p, 0.13, 0.26) - 8 * explode;
    s.audio = [900 + burner * 900, 0.16 * burner, 80];
    return s;
}

/* ---------------- 2. darat: tank ---------------- */
const daratCam = track([
    [0, { yaw: 0.85, pitch: 0.14, dist: 15.5, ty: 0.1, side: -1, my: 0.38 }],
    [0.28, { yaw: 0.42, pitch: 0.25, dist: 15 }],
    [0.42, { yaw: 0.25, pitch: 0.36, dist: 22, ty: 1.0 }],
    [0.6, { yaw: 0.7, pitch: 0.3, dist: 21, ty: 0.9 }],
    [0.72, { yaw: 0.2, pitch: 0.15, dist: 17, ty: 0.1 }],
    [0.86, { yaw: -0.25, pitch: 0.13, dist: 19 }],
    [1, { yaw: -0.5, pitch: 0.3, dist: 20 }]
]);
/* titik pada kubah (ikut putaran dan hentakan) */
function turretPoint(local, turret, recoil) {
    const x = local[0] - recoil - TURRET_PIVOT[0],
        z = local[2] - TURRET_PIVOT[2],
        c = Math.cos(turret),
        sn = Math.sin(turret);
    return [
        c * x + sn * z + TURRET_PIVOT[0],
        local[1],
        -sn * x + c * z + TURRET_PIVOT[2]
    ];
}
function cannon(s, a, f) {
    if (f <= 0 || f >= 1) return 0;
    const recoil = Math.exp(-f * 7) * Math.min(f * 18, 1) * 0.7;
    a.u.recoil = recoil;
    const m = matrixOf(a),
        muzzle = turretPoint(MUZZLE, a.u.turret, recoil);
    const at = M4.apply(m, muzzle),
        dir = M4.dir(m, [Math.cos(a.u.turret), 0, -Math.sin(a.u.turret)]);
    s.emitters.push(
        emit({
            o: at,
            d: dir,
            one: clamp(f * 2.6),
            life: 0.4,
            speed: 8,
            spread: 4,
            s0: 1.3,
            s1: 0.15,
            count: 220
        })
    );
    s.emitters.push(
        emit({
            o: at,
            d: dir,
            one: clamp(f),
            life: 1.5,
            speed: 2.2,
            spread: 1.1,
            s0: 0.5,
            s1: 2.6,
            count: 110,
            smoke: 0.75,
            amt: 0.65,
            c0: [0.95, 0.68, 0.4],
            c1: [0.42, 0.34, 0.28],
            c2: [0.17, 0.14, 0.13],
            grav: [0, 0.5, 0]
        })
    );
    s.emitters.push(
        emit({
            o: at,
            d: dir,
            one: clamp(f * 1.7),
            life: 1.1,
            speed: 34,
            spread: 0.15,
            s0: 0.55,
            s1: 0.12,
            count: 80
        })
    );
    s.fx.flash = Math.max(0, 1 - f * 9) * 0.55;
    s.fx.shock = f < 0.45 ? f / 0.45 : 0;
    s.fx.ab = Math.exp(-f * 6) * 2;
    s.shake = Math.exp(-f * 6) * 0.3;
    return recoil;
}
function darat(p, ctx) {
    const s = base(2, "#ffab4a"),
        odo = ctx.odo;
    s.cam = daratCam(p);
    const speed = 1 - seg(p, 0.3, 0.36) * (1 - seg(p, 0.6, 0.66));
    const explode = seg(p, 0.36, 0.44) - seg(p, 0.54, 0.62);
    const a = actor(
        "tank",
        [0, -1.4 + Math.sin(ctx.time * 13) * 0.008 * speed, 0],
        [0, Math.sin(odo * 1.7) * 0.006 * speed, 0],
        1,
        {
            explode,
            turret: -0.6 * seg(p, 0.63, 0.73),
            wheel: odo / 0.42,
            tread: -odo / 13.32
        }
    );
    s.actors = [a];
    s.main = "tank";
    s.speed = speed;
    const m = matrixOf(a);
    for (const side of [1, -1]) {
        s.emitters.push(
            emit({
                o: M4.apply(m, [-2.9, 0.1, side * 1.4]),
                d: M4.dir(m, [-1, 0.22, 0]),
                speed: 3.4,
                spread: 0.6,
                life: 1.6,
                s0: 0.3,
                s1: 1.9,
                count: 130,
                amt: 0.5 * speed * (1 - explode),
                smoke: 0.6,
                c0: [0.62, 0.43, 0.25],
                c1: [0.44, 0.29, 0.18],
                c2: [0.2, 0.13, 0.1]
            })
        );
        s.emitters.push(
            emit({
                o: M4.apply(m, [-3.25, 1.0, side * 0.55]),
                d: M4.dir(m, [-1, 0.6, 0]),
                speed: 1.4,
                spread: 0.35,
                life: 1.3,
                s0: 0.15,
                s1: 0.9,
                count: 50,
                amt: 0.5 * (1 - explode),
                smoke: 0.8,
                c0: [0.2, 0.17, 0.15],
                c1: [0.13, 0.12, 0.12],
                c2: [0.08, 0.08, 0.08]
            })
        );
    }
    cannon(s, a, (p - 0.77) / 0.16);
    s.ground = ground({
        y: -1.42,
        amp: 2.6,
        scroll: odo,
        size: 34,
        base: [0.2, 0.115, 0.062],
        line: [0.5, 0.3, 0.13],
        fog: [0.3, 0.16, 0.11],
        grid: 0.25,
        contour: 0.3
    });
    anatomy(ctx, s, a, p, 0.42, 0.56);
    s.hud = [
        ["KECEPATAN", num(speed * 54) + " km/j"],
        ["JARAK SASARAN", num(2400 - p * 1500) + " m"]
    ];
    s.travel = speed;
    s.audio = [160 + speed * 140, 0.13 + speed * 0.06, 42];
    return s;
}

/* ---------------- 3. rudal ---------------- */
const rudalCam = track([
    [0, { yaw: 0.3, pitch: 0.02, dist: 16, side: 1, my: 0.38 }],
    [0.2, { yaw: 0.55, pitch: 0.1, dist: 13 }],
    [0.38, { yaw: -0.95, pitch: 0.2, dist: 13 }],
    [0.5, { yaw: 0, pitch: 0.3, dist: 18 }],
    [0.68, { yaw: 0.2, pitch: 0.22, dist: 18 }],
    [0.8, { yaw: -1.2, pitch: 0.18, dist: 14, side: 0.6 }],
    [0.9, { yaw: -0.95, pitch: 0.26, dist: 20, tx: 10, side: 0.3, my: 0.22 }],
    [1, { yaw: -0.35, pitch: 0.16, dist: 22, tx: 14, side: 0 }]
]);
const TARGET = [15.5, 0, 0];
function rudal(p, ctx) {
    const t = ctx.time,
        s = base(3, "#ff5f42");
    s.cam = rudalCam(p);
    const lift = seg(p, 0, 0.18),
        explode = seg(p, 0.5, 0.57) - seg(p, 0.65, 0.72);
    const run = clamp((p - 0.76) / 0.15),
        hit = clamp((p - 0.91) / 0.085);
    const a = actor(
        "missile",
        [
            run * run * 14,
            -7 * (1 - lift) + Math.sin(t * 2.3) * 0.06,
            Math.sin(t * 1.7) * 0.05
        ],
        [0, (1 - seg(p, 0.03, 0.22)) * 1.3, t * 0.6 + p * 7],
        1,
        { explode, shatter: smooth(hit * 3) }
    );
    s.actors = [a];
    s.main = "missile";
    const m = matrixOf(a),
        ex = smooth(explode),
        power = (1 - explode * 0.85) * (hit > 0 ? 0 : 1);
    s.emitters.push(
        flame(m, [-2.85 - 2.2 * ex, 0, 0], [-1, 0, 0], {
            speed: 12,
            spread: 0.35,
            life: 0.24,
            s0: 0.7,
            s1: 0.12,
            count: 420,
            amt: power
        })
    );
    s.emitters.push(
        flame(m, [-3.2 - 2.2 * ex, 0, 0], [-1, 0, 0], {
            speed: 9,
            spread: 0.4,
            life: 1.5,
            s0: 0.25,
            s1: 1.4,
            count: 380,
            amt: 0.45 * power,
            smoke: 0.35,
            c0: [0.95, 0.7, 0.55],
            c1: [0.5, 0.48, 0.55],
            c2: [0.18, 0.19, 0.26]
        })
    );
    if (p > 0.34) {
        s.actors.push(
            actor("drone", TARGET, [t * 0.9, t * 0.6, t * 0.3], 1, {
                scan: seg(p, 0.34, 0.44),
                shatter: smooth(hit * 3)
            })
        );
        if (p < 0.91 && (p < 0.5 || p > 0.73)) {
            const alpha =
                seg(p, 0.36, 0.42) * (1 - seg(p, 0.47, 0.5)) +
                seg(p, 0.73, 0.77);
            s.lock = {
                alpha,
                big: true,
                points: [
                    { p: TARGET, on: true, text: "Sasaran latih terkunci" }
                ]
            };
        }
    }
    anatomy(ctx, s, a, p, 0.52, 0.68);
    if (hit > 0 && hit < 1) {
        s.emitters.push(
            emit({
                o: TARGET,
                one: hit,
                life: 1,
                spread: 9,
                s0: 2.2,
                s1: 0.4,
                count: 520
            })
        );
        s.emitters.push(
            emit({
                o: TARGET,
                one: hit * 0.8,
                life: 1.2,
                spread: 4,
                s0: 1.2,
                s1: 3.8,
                count: 180,
                smoke: 0.8,
                amt: 0.7,
                c0: [1, 0.55, 0.2],
                c1: [0.3, 0.22, 0.2],
                c2: [0.1, 0.09, 0.1]
            })
        );
        s.emitters.push(
            emit({
                o: TARGET,
                one: hit,
                life: 1,
                spread: 20,
                s0: 0.25,
                s1: 0.06,
                count: 260,
                grav: [0, -5, 0]
            })
        );
        s.fx.flash = bump(hit, 0, 0.4) * 0.7;
        s.fx.shock = hit;
        s.shake = (1 - hit) * 0.25;
        s.fx.ab = (1 - hit) * 2;
    }
    s.ground = ground({
        y: -8,
        amp: 3.4,
        scroll: ctx.odo,
        size: 44,
        base: [0.018, 0.022, 0.048],
        line: [0.55, 0.14, 0.13],
        fog: [0.06, 0.055, 0.11],
        grid: 0.22,
        contour: 0.85
    });
    const mach = 0.6 + seg(p, 0.02, 0.3) * 2.2 + seg(p, 0.76, 0.9) * 0.9;
    s.hud = [
        ["JARAK SASARAN", num(Math.max(0, 1 - p / 0.91) * 18000) + " m"],
        ["KECEPATAN", "MACH " + num(mach, 1)]
    ];
    s.speed = 4;
    s.travel = 8 + seg(p, 0.76, 0.9) * 10;
    s.audio = [1700, 0.15 * power + 0.03, 110];
    return s;
}

/* ---------------- 4. laut: kapal selam ---------------- */
const lautCam = track([
    [0, { yaw: 0.25, pitch: 0.06, dist: 17.5, side: -1, my: 0.36 }],
    [0.2, { yaw: 0.75, pitch: 0.12, dist: 15.5 }],
    [0.34, { yaw: 0.1, pitch: 0.72, dist: 24, side: -0.8 }],
    [0.46, { yaw: -0.2, pitch: 0.66, dist: 24 }],
    [0.57, { yaw: -0.42, pitch: 0.24, dist: 28, side: -1 }],
    [0.72, { yaw: 0.12, pitch: 0.3, dist: 28 }],
    [0.82, { yaw: -0.15, pitch: 0.16, dist: 17, ty: 0.8 }],
    [1, { yaw: -0.1, pitch: -0.1, dist: 21, ty: 3.6 }]
]);
function launchFromSub(s, ctx, f) {
    if (f <= 0 || f >= 1) return;
    const at = [HATCHES[1], 0.7 + f * f * 13, 0];
    s.actors.push(
        actor("missile", at, [0, Math.PI / 2, ctx.time * 2], 0.34, {}, "slbm")
    );
    s.emitters.push(
        emit({
            o: [at[0], at[1] - 1.1, 0],
            d: [0, -1, 0],
            speed: 6,
            spread: 0.4,
            life: 0.35,
            s0: 0.7,
            s1: 0.15,
            count: 240
        })
    );
    s.emitters.push(
        emit({
            o: [at[0], at[1] - 1.3, 0],
            d: [0, -1, 0],
            speed: 3,
            spread: 0.9,
            life: 1.4,
            s0: 0.12,
            s1: 0.35,
            count: 260,
            amt: 0.8,
            c0: [0.8, 1, 1],
            c1: [0.4, 0.8, 0.85],
            c2: [0.15, 0.4, 0.5]
        })
    );
}
function ocean(s, ctx, strength) {
    s.emitters.push(
        emit({
            d: [-1, 0.08, 0],
            speed: 0.7,
            life: 7,
            box: [30, 14, 16],
            s0: 0.05,
            s1: 0.09,
            count: 420,
            amt: 0.55 * strength,
            c0: [0.55, 0.9, 0.95],
            c1: [0.4, 0.75, 0.85],
            c2: [0.3, 0.6, 0.75]
        })
    );
}
function laut(p, ctx) {
    const t = ctx.time,
        s = base(4, "#2ff0cc");
    s.cam = lautCam(p);
    const explode = seg(p, 0.52, 0.6) - seg(p, 0.68, 0.76),
        hatch = seg(p, 0.79, 0.84);
    const a = actor(
        "sub",
        [0, Math.sin(t * 0.6) * 0.12, 0],
        [0, Math.sin(p * Math.PI * 2) * 0.04, Math.sin(t * 0.4) * 0.025],
        1,
        { explode, hatch, prop: ctx.spin }
    );
    s.actors = [a];
    s.main = "sub";
    s.sky.depth = seg(p, 0.02, 0.45) * (1 - 0.8 * seg(p, 0.8, 1));
    ocean(s, ctx, 1);
    s.emitters.push(
        flame(
            matrixOf(a),
            [-4.8 - 2.5 * smooth(explode), 0, 0],
            [-1, 0.08, 0],
            {
                speed: 3.2,
                spread: 0.5,
                life: 1.3,
                s0: 0.09,
                s1: 0.18,
                count: 160,
                amt: 0.8 * (1 - explode),
                c0: [0.9, 1, 1],
                c1: [0.5, 0.85, 0.9],
                c2: [0.2, 0.5, 0.6]
            }
        )
    );
    const sonar = seg(p, 0.22, 0.26) * (1 - seg(p, 0.44, 0.5));
    if (sonar > 0) {
        for (let k = 0; k < 4; k++) {
            const q = (t * 0.32 + k / 4) % 1;
            s.lines.push({
                mode: 0,
                from: [0, 0, 0],
                radius: q * 15,
                color: [...hex("#2ff0cc"), (1 - q) * sonar]
            });
        }
        s.ping = true;
    }
    launchFromSub(s, ctx, clamp((p - 0.85) / 0.14));
    anatomy(ctx, s, a, p, 0.56, 0.72);
    s.ground = ground({
        y: -7.5,
        amp: 4,
        scroll: ctx.odo,
        size: 34,
        base: [0.004, 0.035, 0.05],
        line: [0.03, 0.24, 0.24],
        fog: [0.003, 0.035, 0.065],
        grid: 0.2,
        contour: 0.8,
        alpha: 0.9
    });
    s.hud = [
        ["KEDALAMAN", num(30 + 390 * s.sky.depth) + " m"],
        ["KECEPATAN", num(18 - 14 * seg(p, 0.5, 0.56)) + " knot"]
    ];
    s.speed = 0.6;
    s.travel = 1;
    s.audio = [170, 0.1, 38];
    return s;
}

/* ---------------- 5. balistik: ICBM ---------------- */
const balCam = track([
    [0, { yaw: 0.45, pitch: 0.5, dist: 17, ty: -2.6, side: 1, my: 0.36 }],
    [0.1, { yaw: 0.52, pitch: 0.34, dist: 17 }],
    [0.26, { yaw: 0.65, pitch: 0.08, dist: 22, ty: -0.2 }],
    [0.4, { yaw: 0.2, pitch: 0.1, dist: 27, ty: 0 }],
    [0.52, { yaw: -0.15, pitch: 0.02, dist: 22 }],
    [0.68, { yaw: 0.2, pitch: 0.18, dist: 19 }],
    [0.8, { yaw: 0, pitch: 0.2, dist: 24 }],
    [0.9, { yaw: 0.15, pitch: 0.2, dist: 18 }],
    [1, { yaw: 0.25, pitch: 0.1, dist: 12.5, side: 0.5 }]
]);
function balistik(p, ctx) {
    const s = base(5, "#bda8ff");
    s.cam = balCam(p);
    const rise = seg(p, 0.1, 0.27),
        ignite = seg(p, 0.08, 0.11),
        away = seg(p, 0.25, 0.45);
    const stage1 = seg(p, 0.5, 0.63),
        stage2 = seg(p, 0.66, 0.79),
        explode = seg(p, 0.33, 0.38) - seg(p, 0.44, 0.49);
    const tilt = seg(p, 0.69, 0.95) * 2.3,
        heat = seg(p, 0.85, 0.95);
    const gy = -4.12 - away * away * 46;
    const a = actor(
        "icbm",
        [0, -8.2 * (1 - rise), 0],
        [0.3 * seg(p, 0.7, 0.95), -tilt, 0],
        1,
        { explode, stage1, stage2, heat }
    );
    s.actors = [a];
    s.main = "icbm";
    s.sky.alt = seg(p, 0.24, 0.72);
    const m = matrixOf(a);

    if (away < 0.99) {
        s.actors.push(
            actor("silo", [0, gy, 0], [0, 0, 0], 1, {
                door: seg(p, 0.025, 0.095)
            })
        );
        s.ground = ground({
            y: gy + 0.02,
            amp: 1.7,
            size: 30,
            base: [0.055, 0.052, 0.065],
            line: [0.26, 0.2, 0.42],
            fog: [0.08, 0.065, 0.13],
            grid: 0.35,
            hole: 1.2,
            alpha: 1 - seg(p, 0.36, 0.45)
        });
        const billow = seg(p, 0.085, 0.13) * (1 - seg(p, 0.3, 0.4));
        s.emitters.push(
            emit({
                o: [0, gy + 0.2, 0],
                spread: 5.5,
                life: 2.2,
                s0: 0.8,
                s1: 3.4,
                count: 460,
                amt: 0.8 * billow,
                smoke: 0.75,
                grav: [0, 0.6, 0],
                c0: [1, 0.6, 0.3],
                c1: [0.45, 0.39, 0.4],
                c2: [0.16, 0.15, 0.19]
            })
        );
    }
    /* semburan dari tingkat yang sedang menyala */
    const nozzle = stage1 < 0.05 ? -4.15 : stage2 < 0.05 ? -0.8 : 1.25;
    const size = stage1 < 0.05 ? 1 : stage2 < 0.05 ? 0.7 : 0.5;
    const power = ignite * (1 - explode) * (1 - seg(p, 0.8, 0.86));
    s.emitters.push(
        flame(m, [0, nozzle, 0], [0, -1, 0], {
            speed: 11,
            spread: 0.7 * size,
            life: 0.32,
            s0: 1.3 * size,
            s1: 0.2,
            count: 620,
            amt: power
        })
    );
    s.emitters.push(
        flame(m, [0, nozzle - 0.8, 0], [0, -1, 0], {
            speed: 8,
            spread: 0.8 * size,
            life: 1.2,
            s0: 0.5 * size,
            s1: 2.2 * size,
            count: 340,
            amt: 0.38 * power,
            smoke: 0.3,
            c0: [1, 0.72, 0.5],
            c1: [0.46, 0.4, 0.52],
            c2: [0.14, 0.12, 0.22]
        })
    );
    for (const [at, y] of [
        [0.5, -0.55],
        [0.66, 1.42]
    ]) {
        const q = (p - at) / 0.09;
        if (q > 0 && q < 1)
            s.emitters.push(
                emit({
                    o: M4.apply(m, [0, y, 0]),
                    one: q,
                    life: 1,
                    spread: 7,
                    s0: 0.3,
                    s1: 0.06,
                    count: 260,
                    c0: [1, 1, 1],
                    c1: [1, 0.75, 0.4],
                    c2: [0.5, 0.2, 0.4]
                })
            );
    }
    if (heat > 0)
        s.emitters.push(
            flame(m, [0, 4.0, 0], [0, -1, 0], {
                speed: 8,
                spread: 1,
                life: 0.28,
                s0: 1.1,
                s1: 0.2,
                count: 420,
                amt: heat,
                c0: [1, 0.9, 0.7],
                c1: [1, 0.4, 0.08],
                c2: [0.55, 0.06, 0.2]
            })
        );

    /* kamera mengikuti tahap terakhir */
    const follow = seg(p, 0.68, 0.82);
    if (follow > 0) {
        const c = M4.apply(m, [0, 2.9, 0]);
        s.cam.tx = lerp(s.cam.tx, c[0], follow);
        s.cam.ty = lerp(s.cam.ty, c[1], follow);
        s.cam.dist *= 1 - 0.28 * follow;
    }
    const arc = seg(p, 0.72, 0.9);
    if (arc > 0)
        s.lines.push({
            mode: 2,
            from: [-15, -5, -6],
            to: [15, -7, -6],
            height: 14,
            prog: arc,
            dash: 70,
            color: [...hex("#bda8ff"), 0.8 * (1 - seg(p, 0.95, 1))]
        });

    anatomy(ctx, s, a, p, 0.355, 0.46);
    s.shake = ignite * (1 - seg(p, 0.22, 0.34)) * 0.14 + heat * 0.1;
    s.fx.ab = heat * 1.2;
    const alt =
        Math.pow(seg(p, 0.14, 0.72), 1.6) * 1200 * (1 - 0.85 * seg(p, 0.82, 1));
    s.hud = [
        ["KETINGGIAN", num(alt) + " km"],
        ["KECEPATAN", num(seg(p, 0.1, 0.74) * 6.8 + 0.2 * heat, 1) + " km/dtk"]
    ];
    s.travel = 2 + seg(p, 0.2, 0.7) * 6;
    s.audio = [500 + power * 900, 0.06 + 0.2 * power, 48];
    return s;
}

/* ---------------- 6. nuklir ---------------- */
const nukCam = track([
    [0, { yaw: 0.3, pitch: 0.1, dist: 23, ty: 3.0, side: -1, my: 0.34 }],
    [0.3, { yaw: 0.4, pitch: 0.08, dist: 21, ty: 2.7 }],
    [0.75, { yaw: 0.7, pitch: 0.11, dist: 25, ty: 3.6 }],
    [1, { yaw: 0.85, pitch: 0.17, dist: 27, ty: 3.6 }]
]);
function nuklir(p, ctx) {
    const s = base(6, "#ffc23c");
    s.cam = nukCam(p);
    s.main = "burst";
    const age = clamp((p - 0.1) / 0.84),
        boom = p >= 0.1;
    const wave = clamp((p - 0.1) / 0.46);
    s.sky.glow = boom ? 1 - age * 0.82 : 0.05;
    s.ground = ground({
        y: 0,
        amp: 1.3,
        size: 38,
        base: [0.06, 0.03, 0.022],
        line: [0.42, 0.13, 0.05],
        fog: [0.15, 0.062, 0.032],
        grid: 0.35,
        contour: 0.3,
        shockR: wave * 26,
        shockI: boom ? Math.pow(1 - wave, 0.6) : 0
    });
    if (boom) s.cloud = { age, alpha: 1, floor: 0 };
    else
        s.emitters.push(
            emit({
                o: [0, 1.4, 0],
                spread: 0.03,
                life: 1.2,
                s0: 1.6,
                s1: 1.6,
                count: 8,
                amt: 0.8,
                c0: [1, 1, 1],
                c1: [1, 0.9, 0.7],
                c2: [1, 0.6, 0.3]
            })
        );
    if (p > 0.7)
        s.emitters.push(
            emit({
                o: [0, 6, 0],
                box: [30, 6, 22],
                d: [0.2, -1, 0],
                speed: 0.9,
                life: 7,
                s0: 0.07,
                s1: 0.07,
                count: 420,
                amt: seg(p, 0.7, 0.84),
                smoke: 0.5,
                c0: [1, 0.65, 0.3],
                c1: [0.7, 0.62, 0.56],
                c2: [0.45, 0.42, 0.4]
            })
        );
    s.fx.flash = p < 0.1 ? seg(p, 0.085, 0.1) : 1 - seg(p, 0.1, 0.21);
    s.fx.shock = p > 0.2 && p < 0.42 ? (p - 0.2) / 0.22 : 0;
    s.fx.ab = bump(p, 0.2, 0.45) * 1.5;
    s.fx.glitch = bump(p, 0.2, 0.34) * 0.22;
    s.shake = bump(p, 0.2, 0.55) * 0.28;
    s.countdown =
        p < 0.025 || p >= 0.085 ? "" : p < 0.045 ? "3" : p < 0.065 ? "2" : "1";
    s.hud = [
        [
            "WAKTU",
            (boom ? "T+" : "T−") +
                num(boom ? age * 60 : Math.ceil((0.1 - p) * 30)) +
                " dtk"
        ],
        ["STATUS", "SIMULASI"]
    ];
    s.travel = 0.4;
    s.audio = boom
        ? [120 + 200 * (1 - age), 0.2 * (1 - age * 0.7), 32]
        : [90, 0.02, 40];
    return s;
}

/* ---------------- 7. berkas ---------------- */
function berkas(p, ctx) {
    const s = base(0, "#e9e2c4");
    s.cam = { ...CAM, yaw: p * 1.6, pitch: 0.72, dist: 22, side: 0, my: 0.1 };
    s.main = "disc";
    s.swarm = { alpha: 0.34 };
    s.ground = ground({
        y: -2.25,
        size: 14,
        polar: 1,
        fill: 0,
        base: [0.05, 0.06, 0.05],
        line: [0.3, 0.34, 0.24],
        grid: 0.5,
        fog: [0, 0, 0],
        alpha: 0.6
    });
    s.hud = [
        ["ARSIP", "5 BERKAS"],
        ["KLASIFIKASI", "FIKSI"]
    ];
    s.travel = 0.3;
    s.audio = [260, 0.035, 62];
    return s;
}

/* ---------------- 8. hanggar (interaktif) ---------------- */
export const UNITS = {
    jet: {
        dist: 16,
        y: 0,
        s: 1,
        floor: -2.8,
        ty: 0,
        name: "AL-7 Alap-alap",
        action: "Lepas rudal"
    },
    tank: {
        dist: 16,
        y: -1.2,
        s: 1,
        floor: -1.22,
        ty: 0.2,
        name: "BD-90 Badak",
        action: "Tembak meriam"
    },
    missile: {
        dist: 12.5,
        y: 0,
        s: 1.1,
        floor: -2.6,
        ty: 0,
        name: "RD-4 Kilat",
        action: "Nyalakan motor"
    },
    sub: {
        dist: 18.5,
        y: 0,
        s: 1,
        floor: -2.6,
        ty: 0.3,
        name: "KS-12 Hiu",
        action: "Luncurkan"
    },
    icbm: {
        dist: 18,
        y: 0,
        s: 0.9,
        floor: -4.0,
        ty: 0,
        name: "LX-1 Lintas",
        action: "Pisahkan tingkat"
    }
};
export function hanggar(unit, ctx) {
    const lab = ctx.lab,
        t = ctx.time,
        cfg = UNITS[unit],
        s = base(0, lab.color);
    s.cam = {
        ...CAM,
        yaw: 0.6 + lab.yaw,
        pitch: 0.24 + lab.pitch,
        dist: cfg.dist * (1 + lab.explode * 0.3),
        ty: cfg.ty,
        side: 1,
        my: 0.46
    };
    const fired = unit === lab.to ? lab.actT : 99;
    const a = actor(unit, [0, cfg.y, 0], [0, 0, 0], cfg.s, {
        explode: lab.explode,
        holo: lab.mode === "holo" ? 1 : 0,
        prop: t * 4,
        turret: Math.sin(t * 0.4) * 0.5
    });
    s.actors = [a];
    s.main = unit;
    s.vision = lab.mode === "night" ? 1 : lab.mode === "thermal" ? 2 : 0;
    if (unit === "jet") {
        a.u.store = fired < 2.4 ? clamp(fired / 1.8) : 0;
        const m = matrixOf(a),
            ex = smooth(lab.explode);
        for (const side of [1, -1]) {
            s.emitters.push(
                flame(
                    m,
                    [-3.72 - 1.6 * ex, 0, side * (0.36 + 0.25 * ex)],
                    [-1, 0, 0],
                    {
                        speed: 8,
                        spread: 0.2,
                        life: 0.18,
                        s0: 0.45,
                        s1: 0.1,
                        count: 180,
                        amt: (fired < 2.4 ? 1 : 0.55) * (1 - ex)
                    }
                )
            );
        }
    } else if (unit === "tank") cannon(s, a, fired / 1.7);
    else if (unit === "missile") {
        const power = fired < 3 ? Math.sin((Math.PI * fired) / 3) : 0,
            m = matrixOf(a);
        s.emitters.push(
            flame(m, [-2.85 - 2.2 * smooth(lab.explode), 0, 0], [-1, 0, 0], {
                speed: 9,
                spread: 0.3,
                life: 0.22,
                s0: 0.6,
                s1: 0.1,
                count: 320,
                amt: 0.2 + power
            })
        );
        s.emitters.push(
            flame(m, [-3.2, 0, 0], [-1, 0, 0], {
                speed: 7,
                spread: 0.5,
                life: 1.3,
                s0: 0.25,
                s1: 1.4,
                count: 300,
                amt: 0.6 * power,
                smoke: 0.4,
                c0: [0.95, 0.7, 0.55],
                c1: [0.5, 0.48, 0.55],
                c2: [0.18, 0.19, 0.26]
            })
        );
        s.shake = power * 0.08;
    } else if (unit === "sub") {
        a.u.hatch =
            fired < 3.4
                ? Math.min(clamp(fired / 0.5), 1 - clamp((fired - 2.9) / 0.5))
                : 0;
        launchFromSub(s, ctx, clamp((fired - 0.5) / 2.2));
    } else {
        if (fired < 4.2) {
            a.u.stage1 = clamp(fired / 1.6);
            a.u.stage2 = clamp((fired - 1.5) / 1.6);
        }
        const m = matrixOf(a),
            nozzle =
                a.u.stage1 < 0.05 ? -4.15 : a.u.stage2 < 0.05 ? -0.8 : 1.25;
        s.emitters.push(
            flame(m, [0, nozzle, 0], [0, -1, 0], {
                speed: 8,
                spread: 0.5,
                life: 0.3,
                s0: 0.8,
                s1: 0.15,
                count: 320,
                amt: fired < 4.2 ? 1 : 0.15
            })
        );
    }
    if (lab.explode > 0.55)
        s.lock = lockOn(
            ctx,
            a,
            Math.floor(t / 1.8) % 4,
            seg(lab.explode, 0.55, 0.85)
        );
    s.ground = ground({
        y: cfg.floor,
        size: 11,
        polar: 1,
        fill: 0,
        base: [0.02, 0.06, 0.05],
        line: s.accent.map(v => v * 0.6),
        grid: 0.5,
        fog: [0, 0, 0]
    });
    s.hud = [
        ["UNIT", cfg.name],
        [
            "MODE",
            {
                solid: "NYATA",
                holo: "HOLOGRAM",
                night: "MALAM",
                thermal: "TERMAL"
            }[lab.mode]
        ]
    ];
    s.travel = 0.5;
    s.audio = [300, 0.05, 58];
    return s;
}

/* ---------------- 9. penutup ---------------- */
function akhir(p, ctx) {
    const s = base(0, "#ff8a4c");
    s.cam = {
        ...CAM,
        yaw: Math.sin(ctx.time * 0.3) * 0.1,
        pitch: 0.02,
        dist: 18,
        ty: -1.3,
        side: 0,
        my: 0.2
    };
    s.main = "text";
    s.swarm = { alpha: 0.8 };
    s.emitters.push(
        emit({
            o: [0, -6, 0],
            box: [24, 1, 8],
            d: [0, 1, 0],
            speed: 1.3,
            life: 7,
            s0: 0.08,
            s1: 0.03,
            count: 260,
            amt: 0.8
        })
    );
    s.hud = [
        ["OPERASI", "SELESAI"],
        ["KERUSAKAN", "NIHIL"]
    ];
    s.travel = 0.2;
    s.audio = [220, 0.03, 49];
    return s;
}

const SCENES = {
    hero,
    udara,
    darat,
    rudal,
    laut,
    balistik,
    nuklir,
    berkas,
    akhir,
    hanggar: (p, ctx) => hanggar(ctx.lab.to, ctx)
};
export const buildScene = (id, p, ctx) => SCENES[id](p, ctx);

/* ---------------- perangkai dua adegan ---------------- */
const angle = (a, b, t) =>
    a +
    (((((b - a) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * t;
function mixActor(a, b, e) {
    const u = {};
    for (const k in U0)
        u[k] =
            k === "focus"
                ? e < 0.5
                    ? a.u[k]
                    : b.u[k]
                : lerp(a.u[k], b.u[k], e);
    if (a.u.holo > 0.5 && b.u.holo < 0.5) {
        u.holo = 0;
        u.scan = e;
    }
    return {
        key: a.key,
        model: a.model,
        s: lerp(a.s, b.s, e),
        pos: mix3(a.pos, b.pos, e),
        rot: a.rot.map((r, i) => angle(r, b.rot[i], e)),
        u
    };
}
const identity = M4.identity();
const fade = (list, k) =>
    k <= 0.004 ? [] : list.map(e => ({ ...e, amt: e.amt * k }));

export function blend(A, B, T, kind) {
    const e = smooth(T),
        out = { ...(T < 0.5 ? A : B), lock: null, countdown: "" };
    out.cam = {};
    for (const k in CAM) out.cam[k] = lerp(A.cam[k], B.cam[k], e);

    const later = new Map(B.actors.map(a => [a.key, a]));
    out.actors = [];
    for (const a of A.actors) {
        const b = later.get(a.key);
        if (b) {
            out.actors.push(mixActor(a, b, e));
            later.delete(a.key);
        } else if (T < 0.6)
            out.actors.push({
                ...a,
                u: { ...a.u, shatter: Math.max(a.u.shatter, clamp(T * 1.9)) }
            });
    }
    for (const b of later.values())
        if (T > 0.5)
            out.actors.push({
                ...b,
                u: {
                    ...b.u,
                    scan: Math.min(b.u.scan, clamp((T - 0.56) / 0.44))
                }
            });

    const solid = (S, id) => S.actors.find(a => a.key === id);
    if (A.main && B.main && A.main !== B.main) {
        const a = solid(A, A.main),
            b = solid(B, B.main);
        const mid = smooth(T / 0.12) * (1 - smooth((T - 0.76) / 0.24)) * 0.85;
        out.swarm = {
            from: A.main,
            to: B.main,
            t: clamp((T - 0.08) / 0.76),
            mA: a ? matrixOf(a) : identity,
            mB: b ? matrixOf(b) : identity,
            alpha: Math.max(
                mid,
                T < 0.5 ? A.swarm?.alpha || 0 : B.swarm?.alpha || 0
            )
        };
    } else out.swarm = T < 0.5 ? A.swarm : B.swarm;

    out.emitters = [
        ...fade(A.emitters, 1 - T * 2.2),
        ...fade(B.emitters, T * 2.2 - 1.2)
    ];
    const half = T < 0.5 ? 1 - smooth(T * 2) : smooth(T * 2 - 1);
    const src = T < 0.5 ? A : B;
    out.ground = src.ground && {
        ...src.ground,
        alpha: src.ground.alpha * half
    };
    out.cloud = src.cloud && { ...src.cloud, alpha: src.cloud.alpha * half };
    out.lines = src.lines.map(l => ({
        ...l,
        color: [l.color[0], l.color[1], l.color[2], l.color[3] * half]
    }));

    const water = kind === "rudal>laut" || kind === "laut>balistik";
    out.sky = {
        a: A.sky.id,
        b: B.sky.id,
        t: water ? seg(T, 0.42, 0.6) : e,
        depth: A.sky.id === 4 ? A.sky.depth : B.sky.depth,
        alt: A.sky.id === 5 ? A.sky.alt : B.sky.alt,
        glow: A.sky.id === 6 ? A.sky.glow : B.sky.glow
    };
    out.light = {};
    for (const k in A.light)
        out.light[k] = mix3(
            A.light[k],
            B.light[k],
            water ? seg(T, 0.42, 0.6) : e
        );
    out.accent = mix3(A.accent, B.accent, e);
    out.fx = {};
    for (const k in FX0) out.fx[k] = lerp(A.fx[k], B.fx[k], e);
    out.shake = lerp(A.shake, B.shake, e);
    out.speed = lerp(A.speed, B.speed, e);
    out.travel = lerp(A.travel, B.travel, e);
    out.vision = T < 0.5 ? A.vision : B.vision;

    /* aksen khusus tiap peralihan */
    const fx = out.fx,
        mid = bump(T, 0, 1);
    fx.ab += mid * 0.8;
    if (kind === "udara>darat") {
        fx.glitch += bump(T, 0.25, 0.7) * 0.3;
    } else if (kind === "darat>rudal") {
        fx.flash = Math.max(fx.flash, bump(T, 0.0, 0.34) * 0.75);
        if (T < 0.4) fx.shock = T / 0.4;
    } else if (kind === "rudal>laut") {
        fx.water = seg(T, 0.08, 0.5);
        fx.waterA = 1 - seg(T, 0.68, 0.96);
    } else if (kind === "laut>balistik") {
        fx.water = 1 - seg(T, 0.45, 0.88);
        fx.waterA = seg(T, 0.06, 0.36);
    } else if (kind === "balistik>nuklir") {
        fx.flash = Math.max(fx.flash, bump(T, 0.34, 0.82) * 0.95);
        fx.glitch += bump(T, 0.3, 0.6) * 0.4;
    } else if (kind === "nuklir>berkas") {
        fx.glitch += bump(T, 0.2, 0.8) * 0.7;
    } else {
        fx.shock = T;
        fx.glitch += bump(T, 0.35, 0.65) * 0.2;
    }
    return out;
}
