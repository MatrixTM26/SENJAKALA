/* Bentuk partikel: disampel dari permukaan model, sehingga kawanan titik bisa "menjadi" kendaraan */
import { rng } from "./math.js";
import { STRIDE, ANIM } from "./mesh.js";
import { TREAD, TREAD_PERIMETER } from "../models/tank.js";

/* salinan lintasan rantai di shader, untuk mata rantai yang koordinatnya lokal */
function treadPoint(s, side, p) {
    const { L, R, y } = TREAD;
    const d = (s % 1) * TREAD_PERIMETER;
    let cx, cy, phi;
    if (d < L) {
        phi = -Math.PI / 2;
        cx = -L / 2 + d;
        cy = y - R;
    } else if (d < L + Math.PI * R) {
        phi = -Math.PI / 2 + (d - L) / R;
        cx = L / 2 + R * Math.cos(phi);
        cy = y + R * Math.sin(phi);
    } else if (d < 2 * L + Math.PI * R) {
        phi = Math.PI / 2;
        cx = L / 2 - (d - L - Math.PI * R);
        cy = y + R;
    } else {
        phi = Math.PI / 2 + (d - 2 * L - Math.PI * R) / R;
        cx = -L / 2 + R * Math.cos(phi);
        cy = y + R * Math.sin(phi);
    }
    const a = phi - Math.PI / 2,
        c = Math.cos(a),
        sn = Math.sin(a);
    return [p[0] * c - p[1] * sn + cx, p[0] * sn + p[1] * c + cy, p[2] + side];
}

export function sampleMesh(model, N, seed = 5) {
    const { data, count } = model,
        R = rng(seed);
    const tris = count / 3,
        verts = new Float32Array(tris * 9),
        cdf = new Float32Array(tris);
    let total = 0;
    for (let t = 0; t < tris; t++) {
        const pts = [0, 1, 2].map(k => {
            const o = (t * 3 + k) * STRIDE;
            const p = [data[o], data[o + 1], data[o + 2]];
            return data[o + 18] === ANIM.TREAD
                ? treadPoint(data[o + 12], data[o + 13], p)
                : p;
        });
        pts.forEach((p, k) => verts.set(p, t * 9 + k * 3));
        const [a, b, c] = pts;
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
            v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        total += Math.hypot(
            u[1] * v[2] - u[2] * v[1],
            u[2] * v[0] - u[0] * v[2],
            u[0] * v[1] - u[1] * v[0]
        );
        cdf[t] = total;
    }
    const out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
        const r = R() * total;
        let lo = 0,
            hi = tris - 1;
        while (lo < hi) {
            const m = (lo + hi) >> 1;
            if (cdf[m] < r) lo = m + 1;
            else hi = m;
        }
        let a = R(),
            b = R();
        if (a + b > 1) {
            a = 1 - a;
            b = 1 - b;
        }
        for (let k = 0; k < 3; k++) {
            const o = lo * 9 + k;
            out[i * 3 + k] =
                verts[o] +
                (verts[o + 3] - verts[o]) * a +
                (verts[o + 6] - verts[o]) * b;
        }
    }
    return out;
}

export function burstShape(N) {
    const R = rng(91),
        out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
        const u = R() * 2 - 1,
            a = R() * Math.PI * 2,
            q = Math.sqrt(1 - u * u),
            r = 2 + R() * R() * 9;
        out.set([q * Math.cos(a) * r, u * r * 0.7, q * Math.sin(a) * r], i * 3);
    }
    return out;
}

/* cakram radar: cincin dan jari-jari */
export function discShape(N) {
    const R = rng(17),
        out = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
        let r, a;
        if (i % 4 === 0) {
            a = (((R() * 16) | 0) / 16) * Math.PI * 2;
            r = 1 + R() * 7;
        } else {
            a = R() * Math.PI * 2;
            r = (1 + ((R() * 5) | 0)) * 1.45 + (R() - 0.5) * 0.06;
        }
        out.set(
            [
                Math.cos(a) * r,
                -2.2 + (R() - 0.5) * 0.08 + (i % 61 === 0 ? R() * 5 : 0),
                Math.sin(a) * r
            ],
            i * 3
        );
    }
    return out;
}

export function textShape(N, lines) {
    const W = 1000,
        H = lines.length > 1 ? 520 : 240;
    const cv = document.createElement("canvas");
    cv.width = W;
    cv.height = H;
    const g = cv.getContext("2d", { willReadFrequently: true });
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const lh = H / lines.length;
    lines.forEach((t, i) => {
        let size = lh * 0.9;
        const font = () =>
            (g.font = `900 ${size}px "Saira Stencil One", "Saira Condensed", "Arial Narrow", sans-serif`);
        font();
        const w = g.measureText(t).width;
        if (w > W * 0.96) {
            size *= (W * 0.96) / w;
            font();
        }
        g.fillText(t, W / 2, lh * (i + 0.5) + 4);
    });
    const px = g.getImageData(0, 0, W, H).data,
        pts = [];
    for (let y = 0; y < H; y += 3)
        for (let x = 0; x < W; x += 3)
            if (px[(y * W + x) * 4 + 3] > 128) pts.push([x, y]);
    if (!pts.length) pts.push([W / 2, H / 2]);
    const R = rng(7),
        out = new Float32Array(N * 3),
        k = (lines.length > 1 ? 7.4 : 10.5) / W;
    for (let i = 0; i < N; i++) {
        const p = pts[(R() * pts.length) | 0],
            stray = R() < 0.08;
        out[i * 3] =
            (p[0] - W / 2 + (R() - 0.5) * 3) * k +
            (stray ? (R() - 0.5) * 4 : 0);
        out[i * 3 + 1] =
            -(p[1] - H / 2 + (R() - 0.5) * 3) * k +
            (stray ? (R() - 0.5) * 3 : 0);
        out[i * 3 + 2] = (R() - 0.5) * (stray ? 4 : 0.3);
    }
    return out;
}
