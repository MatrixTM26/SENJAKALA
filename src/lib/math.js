/* Matematika: easing, angka acak, dan matriks 4x4 (kolom-mayor) */
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
};
/* 0..1 halus di antara a dan b */
export const seg = (p, a, b) => smooth((p - a) / (b - a));
/* naik lalu turun di antara a dan b */
export const bump = (p, a, b) => Math.sin(clamp((p - a) / (b - a)) * Math.PI);
export const damp = (cur, target, rate, dt) =>
    lerp(cur, target, 1 - Math.exp(-rate * dt));
export const easeOutExpo = t => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

export function rng(seed) {
    return function () {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

export const M4 = {
    identity: () =>
        new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
    /* sx/sy menggeser pusat proyeksi tanpa mengubah perspektif */
    perspective(fovy, aspect, near, far, sx = 0, sy = 0) {
        const f = 1 / Math.tan(fovy / 2),
            nf = 1 / (near - far);
        return new Float32Array([
            f / aspect,
            0,
            0,
            0,
            0,
            f,
            0,
            0,
            -sx,
            -sy,
            (far + near) * nf,
            -1,
            0,
            0,
            2 * far * near * nf,
            0
        ]);
    },
    lookAt(e, c, u = [0, 1, 0]) {
        let zx = e[0] - c[0],
            zy = e[1] - c[1],
            zz = e[2] - c[2];
        let l = Math.hypot(zx, zy, zz) || 1;
        zx /= l;
        zy /= l;
        zz /= l;
        let xx = u[1] * zz - u[2] * zy,
            xy = u[2] * zx - u[0] * zz,
            xz = u[0] * zy - u[1] * zx;
        l = Math.hypot(xx, xy, xz) || 1;
        xx /= l;
        xy /= l;
        xz /= l;
        const yx = zy * xz - zz * xy,
            yy = zz * xx - zx * xz,
            yz = zx * xy - zy * xx;
        return new Float32Array([
            xx,
            yx,
            zx,
            0,
            xy,
            yy,
            zy,
            0,
            xz,
            yz,
            zz,
            0,
            -(xx * e[0] + xy * e[1] + xz * e[2]),
            -(yx * e[0] + yy * e[1] + yz * e[2]),
            -(zx * e[0] + zy * e[1] + zz * e[2]),
            1
        ]);
    },
    mul(a, b) {
        const o = new Float32Array(16);
        for (let c = 0; c < 4; c++)
            for (let r = 0; r < 4; r++)
                o[c * 4 + r] =
                    a[r] * b[c * 4] +
                    a[4 + r] * b[c * 4 + 1] +
                    a[8 + r] * b[c * 4 + 2] +
                    a[12 + r] * b[c * 4 + 3];
        return o;
    },
    /* model = geser * yaw(Y) * pitch(Z) * roll(X) * skala; sumbu X adalah arah depan */
    compose(pos, rot = [0, 0, 0], s = 1) {
        const [yaw, pitch, roll] = rot;
        const cy = Math.cos(yaw),
            sy = Math.sin(yaw),
            cp = Math.cos(pitch),
            sp = Math.sin(pitch),
            cr = Math.cos(roll),
            sr = Math.sin(roll);
        const Y = [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1];
        const Z = [cp, sp, 0, 0, -sp, cp, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
        const X = [1, 0, 0, 0, 0, cr, sr, 0, 0, -sr, cr, 0, 0, 0, 0, 1];
        const m = M4.mul(M4.mul(Y, Z), X);
        for (let i = 0; i < 12; i++) if (i % 4 !== 3) m[i] *= s;
        m[12] = pos[0];
        m[13] = pos[1];
        m[14] = pos[2];
        return m;
    },
    apply(m, p) {
        return [
            m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12],
            m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
            m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]
        ];
    },
    /* arah (tanpa translasi), dinormalkan */
    dir(m, p) {
        const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2],
            y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2],
            z = m[2] * p[0] + m[6] * p[1] + m[10] * p[2];
        const l = Math.hypot(x, y, z) || 1;
        return [x / l, y / l, z / l];
    },
    project(m, p) {
        const x = p[0],
            y = p[1],
            z = p[2];
        const w = m[3] * x + m[7] * y + m[11] * z + m[15];
        return [
            (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
            (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
            w
        ];
    },
    invert(a) {
        const [
            a00,
            a01,
            a02,
            a03,
            a10,
            a11,
            a12,
            a13,
            a20,
            a21,
            a22,
            a23,
            a30,
            a31,
            a32,
            a33
        ] = a;
        const b00 = a00 * a11 - a01 * a10,
            b01 = a00 * a12 - a02 * a10,
            b02 = a00 * a13 - a03 * a10,
            b03 = a01 * a12 - a02 * a11,
            b04 = a01 * a13 - a03 * a11,
            b05 = a02 * a13 - a03 * a12;
        const b06 = a20 * a31 - a21 * a30,
            b07 = a20 * a32 - a22 * a30,
            b08 = a20 * a33 - a23 * a30,
            b09 = a21 * a32 - a22 * a31,
            b10 = a21 * a33 - a23 * a31,
            b11 = a22 * a33 - a23 * a32;
        const d =
            1 /
            (b00 * b11 -
                b01 * b10 +
                b02 * b09 +
                b03 * b08 -
                b04 * b07 +
                b05 * b06);
        return new Float32Array([
            (a11 * b11 - a12 * b10 + a13 * b09) * d,
            (a02 * b10 - a01 * b11 - a03 * b09) * d,
            (a31 * b05 - a32 * b04 + a33 * b03) * d,
            (a22 * b04 - a21 * b05 - a23 * b03) * d,
            (a12 * b08 - a10 * b11 - a13 * b07) * d,
            (a00 * b11 - a02 * b08 + a03 * b07) * d,
            (a32 * b02 - a30 * b05 - a33 * b01) * d,
            (a20 * b05 - a22 * b02 + a23 * b01) * d,
            (a10 * b10 - a11 * b08 + a13 * b06) * d,
            (a01 * b08 - a00 * b10 - a03 * b06) * d,
            (a30 * b04 - a31 * b02 + a33 * b00) * d,
            (a21 * b02 - a20 * b04 - a23 * b00) * d,
            (a11 * b07 - a10 * b09 - a12 * b06) * d,
            (a00 * b09 - a01 * b07 + a02 * b06) * d,
            (a31 * b01 - a30 * b03 - a32 * b00) * d,
            (a20 * b03 - a21 * b01 + a22 * b00) * d
        ]);
    }
};
