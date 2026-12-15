/* Renderer WebGL2 tanpa library */
import * as S from "./shaders.js";
import { STRIDE } from "./mesh.js";
import { rng } from "./math.js";
import { sampleMesh, burstShape, discShape, textShape } from "./shapes.js";
import { buildJet } from "../models/jet.js";
import { buildTank } from "../models/tank.js";
import { buildMissile } from "../models/missile.js";
import { buildSubmarine } from "../models/submarine.js";
import { buildICBM } from "../models/icbm.js";
import { buildSilo, buildDrone } from "../models/props.js";

/* urutan bentuk kawanan partikel */
export const SHAPES = {
    jet: 0,
    tank: 1,
    missile: 2,
    sub: 3,
    icbm: 4,
    burst: 5,
    disc: 6,
    text: 7
};

export function createRenderer(
    canvas,
    { mobile = false, particles = 30000 } = {}
) {
    const gl = canvas.getContext("webgl2", {
        antialias: false,
        alpha: false,
        powerPreference: "high-performance"
    });
    if (!gl) return null;

    /* ---------- utilitas ---------- */
    function program(vs, fs) {
        const p = gl.createProgram();
        for (const [type, src] of [
            [gl.VERTEX_SHADER, vs],
            [gl.FRAGMENT_SHADER, fs]
        ]) {
            const sh = gl.createShader(type);
            gl.shaderSource(sh, src);
            gl.compileShader(sh);
            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
                throw new Error("Shader: " + gl.getShaderInfoLog(sh));
            gl.attachShader(p, sh);
        }
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS))
            throw new Error("Link: " + gl.getProgramInfoLog(p));
        const u = {};
        for (
            let i = 0;
            i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
            i++
        ) {
            const info = gl.getActiveUniform(p, i);
            u[info.name.replace("[0]", "")] = {
                loc: gl.getUniformLocation(p, info.name),
                type: info.type
            };
        }
        if (u.uNoise) {
            gl.useProgram(p);
            gl.uniform1i(u.uNoise.loc, 2);
        }
        return { p, u };
    }
    /* isi uniform berdasarkan tipenya */
    function use(pr, values) {
        gl.useProgram(pr.p);
        for (const name in values) {
            const u = pr.u[name],
                v = values[name];
            if (!u) continue;
            switch (u.type) {
                case gl.FLOAT:
                    gl.uniform1f(u.loc, v);
                    break;
                case gl.FLOAT_VEC2:
                    gl.uniform2fv(u.loc, v);
                    break;
                case gl.FLOAT_VEC3:
                    gl.uniform3fv(u.loc, v);
                    break;
                case gl.FLOAT_VEC4:
                    gl.uniform4fv(u.loc, v);
                    break;
                case gl.FLOAT_MAT4:
                    gl.uniformMatrix4fv(u.loc, false, v);
                    break;
                default:
                    gl.uniform1i(u.loc, v);
            }
        }
    }
    function buffer(data, usage = gl.STATIC_DRAW) {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, data, usage);
        return b;
    }
    function attrib(loc, size, stride = 0, offset = 0) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, stride, offset);
    }
    function vao(fn) {
        const v = gl.createVertexArray();
        gl.bindVertexArray(v);
        fn();
        gl.bindVertexArray(null);
        return v;
    }

    /* tekstur derau 3D dipakai bersama oleh awan, langit, tanah, dan cat */
    const R = rng(1234);
    const noiseData = new Uint8Array(32 * 32 * 32).map(() => R() * 256);
    const noiseTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_3D, noiseTex);
    gl.texImage3D(
        gl.TEXTURE_3D,
        0,
        gl.R8,
        32,
        32,
        32,
        0,
        gl.RED,
        gl.UNSIGNED_BYTE,
        noiseData
    );
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R])
        gl.texParameteri(gl.TEXTURE_3D, w, gl.REPEAT);
    gl.activeTexture(gl.TEXTURE0);

    const P = {
        model: program(S.MODEL_VS, S.MODEL_FS),
        sky: program(S.QUAD_VS, S.SKY_FS),
        ground: program(S.GROUND_VS, S.GROUND_FS),
        line: program(S.LINE_VS, S.LINE_FS),
        emit: program(S.EMIT_VS, S.EMIT_FS),
        swarm: program(S.SWARM_VS, S.EMIT_FS),
        cloud: program(S.QUAD_VS, S.CLOUD_FS),
        blit: program(S.QUAD_VS, S.BLIT_FS),
        bright: program(S.QUAD_VS, S.BRIGHT_FS),
        blur: program(S.QUAD_VS, S.BLUR_FS),
        comp: program(S.QUAD_VS, S.COMP_FS)
    };

    /* ---------- model ---------- */
    const models = {
        jet: buildJet(),
        tank: buildTank(),
        missile: buildMissile(),
        sub: buildSubmarine(),
        icbm: buildICBM(),
        silo: buildSilo(),
        drone: buildDrone()
    };
    const layout = [
        [0, 3, 0],
        [1, 3, 3],
        [2, 3, 6],
        [3, 3, 9],
        [4, 3, 12],
        [5, 3, 15],
        [6, 4, 18],
        [7, 3, 22]
    ];
    for (const m of Object.values(models)) {
        m.vao = vao(() => {
            buffer(m.data);
            layout.forEach(([loc, size, off]) =>
                attrib(loc, size, STRIDE * 4, off * 4)
            );
        });
    }

    /* ---------- kawanan partikel ---------- */
    const N = particles;
    const shapeData = [
        sampleMesh(models.jet, N, 1),
        sampleMesh(models.tank, N, 2),
        sampleMesh(models.missile, N, 3),
        sampleMesh(models.sub, N, 4),
        sampleMesh(models.icbm, N, 5),
        burstShape(N),
        discShape(N),
        new Float32Array(N * 3)
    ];
    let textBuf;
    const swarmVAO = vao(() => {
        shapeData.forEach((d, i) => {
            const b = buffer(d, i === 7 ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
            if (i === 7) textBuf = b;
            attrib(i, 3);
        });
        buffer(new Float32Array(N * 4).map(() => R()));
        attrib(8, 4);
    });

    /* ---------- pemancar, tanah, garis ---------- */
    const EMAX = 6000;
    const emitVAO = vao(() => {
        buffer(new Float32Array(EMAX * 4).map(() => R()));
        attrib(0, 4);
    });

    const G = mobile ? 72 : 110;
    const grid = new Float32Array(G * G * 12);
    let gi = 0;
    for (let i = 0; i < G; i++)
        for (let j = 0; j < G; j++) {
            const x0 = (i / G) * 2 - 1,
                x1 = ((i + 1) / G) * 2 - 1,
                z0 = (j / G) * 2 - 1,
                z1 = ((j + 1) / G) * 2 - 1;
            grid.set([x0, z0, x1, z0, x1, z1, x0, z0, x1, z1, x0, z1], gi);
            gi += 12;
        }
    const gridVAO = vao(() => {
        buffer(grid);
        attrib(0, 2);
    });
    const lineVAO = vao(() => {
        buffer(new Float32Array(161).map((_, i) => i / 160));
        attrib(0, 1);
    });
    const emptyVAO = gl.createVertexArray();

    /* ---------- framebuffer ---------- */
    let W = 0,
        H = 0,
        fb = null;
    const samples = Math.min(mobile ? 2 : 4, gl.getParameter(gl.MAX_SAMPLES));
    function target(w, h) {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA8,
            w,
            h,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            null
        );
        for (const [k, v] of [
            [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
            [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
            [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
            [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
        ])
            gl.texParameteri(gl.TEXTURE_2D, k, v);
        const fbo = gl.createFramebuffer();
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
        gl.framebufferTexture2D(
            gl.FRAMEBUFFER,
            gl.COLOR_ATTACHMENT0,
            gl.TEXTURE_2D,
            tex,
            0
        );
        return { fbo, tex, w, h };
    }
    function resize(w, h) {
        if (w === W && h === H) return;
        W = w;
        H = h;
        canvas.width = w;
        canvas.height = h;
        if (fb) {
            [fb.scene, fb.a, fb.b, fb.cloud].forEach(t => {
                gl.deleteTexture(t.tex);
                gl.deleteFramebuffer(t.fbo);
            });
            gl.deleteRenderbuffer(fb.col);
            gl.deleteRenderbuffer(fb.depth);
            gl.deleteFramebuffer(fb.ms);
        }
        const ms = gl.createFramebuffer(),
            col = gl.createRenderbuffer(),
            depth = gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER, col);
        gl.renderbufferStorageMultisample(
            gl.RENDERBUFFER,
            samples,
            gl.RGBA8,
            w,
            h
        );
        gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
        gl.renderbufferStorageMultisample(
            gl.RENDERBUFFER,
            samples,
            gl.DEPTH_COMPONENT24,
            w,
            h
        );
        gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
        gl.framebufferRenderbuffer(
            gl.FRAMEBUFFER,
            gl.COLOR_ATTACHMENT0,
            gl.RENDERBUFFER,
            col
        );
        gl.framebufferRenderbuffer(
            gl.FRAMEBUFFER,
            gl.DEPTH_ATTACHMENT,
            gl.RENDERBUFFER,
            depth
        );
        const bw = Math.max(2, w >> 2),
            bh = Math.max(2, h >> 2),
            cs = mobile ? 0.4 : 0.5;
        fb = {
            ms,
            col,
            depth,
            scene: target(w, h),
            a: target(bw, bh),
            b: target(bw, bh),
            cloud: target(Math.max(2, (w * cs) | 0), Math.max(2, (h * cs) | 0))
        };
    }

    function full(dst, pr, values, tex) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fbo : null);
        gl.viewport(0, 0, dst ? dst.w : W, dst ? dst.h : H);
        use(pr, values);
        if (tex) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, tex);
        }
        gl.bindVertexArray(emptyVAO);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const toScene = () => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb.ms);
        gl.viewport(0, 0, W, H);
    };

    /* ---------- satu bingkai ---------- */
    function render(f) {
        const { vp, invVP, eye, time, accent } = f;
        const pxPerUnit = H / 2 / Math.tan(f.fov / 2);
        toScene();
        gl.depthMask(true);
        gl.clear(gl.DEPTH_BUFFER_BIT);

        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        use(P.sky, {
            uInvVP: invVP,
            uEye: eye,
            uTime: time,
            uTravel: f.sky.travel,
            uEnvA: f.sky.a,
            uEnvB: f.sky.b,
            uEnvT: f.sky.t,
            uDepth: f.sky.depth,
            uAlt: f.sky.alt,
            uGlow: f.sky.glow
        });
        gl.bindVertexArray(emptyVAO);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

        const g = f.ground;
        if (g && g.alpha > 0.004) {
            use(P.ground, {
                uVP: vp,
                uY: g.y,
                uAmp: g.amp,
                uScroll: g.scroll,
                uSize: g.size,
                uBase: g.base,
                uLine: g.line,
                uFog: g.fog,
                uFill: g.fill,
                uPolar: g.polar,
                uAlpha: g.alpha,
                uTime: time,
                uShockR: g.shockR,
                uShockI: g.shockI,
                uGrid: g.grid,
                uHole: g.hole,
                uContour: g.contour
            });
            gl.depthMask(g.fill > 0.6 && g.alpha > 0.9);
            gl.bindVertexArray(gridVAO);
            gl.drawArrays(gl.TRIANGLES, 0, G * G * 6);
            gl.depthMask(true);
        }

        gl.disable(gl.BLEND);
        for (const a of f.actors) {
            const m = models[a.model],
                u = a.u;
            use(P.model, {
                uVP: vp,
                uModel: a.matrix,
                uEye: eye,
                uAccent: accent,
                uSun: f.light.sun,
                uSunCol: f.light.sunCol,
                uSky: f.light.sky,
                uGnd: f.light.gnd,
                uTime: time,
                uScanAxis: m.scanAxis,
                uScanRange: m.scanRange,
                uExplode: u.explode,
                uShatter: u.shatter,
                uTurret: u.turret,
                uRecoil: u.recoil,
                uWheel: u.wheel,
                uTread: u.tread,
                uProp: u.prop,
                uStage1: u.stage1,
                uStage2: u.stage2,
                uHatch: u.hatch,
                uStore: u.store,
                uDoor: u.door,
                uFairing: u.fairing,
                uHolo: u.holo,
                uScan: u.scan,
                uClipY: u.clipY,
                uFocus: u.focus,
                uFocusAmt: u.focusAmt,
                uGlowAmt: u.glow,
                uHeat: u.heat
            });
            gl.bindVertexArray(m.vao);
            gl.drawArrays(gl.TRIANGLES, 0, m.count);
        }

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

        const c = f.cloud;
        if (c && c.alpha > 0.004) {
            gl.disable(gl.DEPTH_TEST);
            gl.disable(gl.BLEND);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, null);
            full(fb.cloud, P.cloud, {
                uInvVP: invVP,
                uEye: eye,
                uAge: c.age,
                uTime: time,
                uFloor: c.floor,
                uSteps: mobile ? 30 : 46
            });
            toScene();
            gl.enable(gl.BLEND);
            use(P.blit, { uAlpha: c.alpha });
            gl.bindTexture(gl.TEXTURE_2D, fb.cloud.tex);
            gl.bindVertexArray(emptyVAO);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
            gl.enable(gl.DEPTH_TEST);
        }

        gl.depthMask(false);
        for (const l of f.lines) {
            use(P.line, {
                uVP: vp,
                uFrom: l.from,
                uTo: l.to || l.from,
                uRadius: l.radius || 0,
                uMode: l.mode,
                uProg: l.prog ?? 1,
                uHeight: l.height || 0,
                uColor: l.color,
                uDash: l.dash || 0,
                uTime: time
            });
            gl.bindVertexArray(lineVAO);
            gl.drawArrays(gl.LINE_STRIP, 0, 161);
        }

        let offset = 0;
        for (const e of f.emitters) {
            if (e.amt <= 0.004) continue;
            const count = Math.min(
                EMAX,
                Math.round(e.count * (mobile ? 0.55 : 1))
            );
            if (offset + count > EMAX) offset = 0;
            use(P.emit, {
                uVP: vp,
                uOrigin: e.o,
                uDir: e.d,
                uGrav: e.grav || [0, 0, 0],
                uBox: e.box || [0, 0, 0],
                uC0: e.c0,
                uC1: e.c1,
                uC2: e.c2,
                uTime: time,
                uSpeed: e.speed,
                uSpread: e.spread,
                uLife: e.life,
                uS0: e.s0,
                uS1: e.s1,
                uOne: e.one ?? -1,
                uPx: pxPerUnit,
                uAmt: e.amt,
                uSmoke: e.smoke || 0
            });
            gl.bindVertexArray(emitVAO);
            gl.drawArrays(gl.POINTS, offset, count);
            offset += count;
        }

        const s = f.swarm;
        if (s && s.alpha > 0.004) {
            gl.blendFunc(gl.ONE, gl.ONE);
            use(P.swarm, {
                uVP: vp,
                uMA: s.mA,
                uMB: s.mB,
                uFrom: s.from,
                uTo: s.to,
                uT: s.t,
                uTime: time,
                uAlpha: s.alpha,
                uPx: pxPerUnit,
                uAspect: W / H,
                uPointer: s.pointer,
                uPointerAmt: s.pointerAmt,
                uColor: s.color
            });
            gl.bindVertexArray(swarmVAO);
            gl.drawArrays(gl.POINTS, 0, N);
        }
        gl.depthMask(true);

        /* resolve MSAA, bloom, komposit */
        gl.disable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb.ms);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb.scene.fbo);
        gl.blitFramebuffer(
            0,
            0,
            W,
            H,
            0,
            0,
            W,
            H,
            gl.COLOR_BUFFER_BIT,
            gl.NEAREST
        );
        full(fb.a, P.bright, { uTex: 0 }, fb.scene.tex);
        for (const spread of [1, 2.4]) {
            full(
                fb.b,
                P.blur,
                { uTex: 0, uDir: [spread / fb.a.w, 0] },
                fb.a.tex
            );
            full(
                fb.a,
                P.blur,
                { uTex: 0, uDir: [0, spread / fb.a.h] },
                fb.b.tex
            );
        }
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, fb.a.tex);
        const q = f.post;
        full(
            null,
            P.comp,
            {
                uScene: 0,
                uBloom: 1,
                uTime: time % 100,
                uAb: q.ab,
                uFlash: q.flash,
                uShock: q.shock,
                uGlitch: q.glitch,
                uAspect: W / H,
                uWater: q.water,
                uWaterA: q.waterA,
                uVision: q.vision,
                uCenter: q.center,
                uAccent: accent
            },
            fb.scene.tex
        );
    }

    function setText(lines) {
        gl.bindBuffer(gl.ARRAY_BUFFER, textBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, textShape(N, lines));
    }

    const triangles = Object.values(models).reduce(
        (n, m) => n + m.count / 3,
        0
    );
    return { render, resize, setText, models, particles: N, triangles };
}
