import { clamp, lerp, smooth, seg, damp, easeOutExpo, M4 } from "./lib/math.js";
import { createRenderer, SHAPES } from "./lib/renderer.js";
import { buildScene, blend, hanggar, UNITS } from "./scenes.js";
import { sampleMesh } from "./lib/shapes.js";
import { createAudio } from "./lib/audio.js";
import { createRadar } from "./lib/radar.js";
import { buildJet } from "./models/jet.js";
import { buildTank } from "./models/tank.js";
import { buildMissile } from "./models/missile.js";
import { buildSubmarine } from "./models/submarine.js";
import { buildICBM } from "./models/icbm.js";
import {
    $,
    $$,
    REDUCED,
    FINE,
    fmt,
    splitChars,
    scatter,
    scramble,
    shards,
    tileWipe,
    countUp,
    setupCursor
} from "./lib/ui.js";

/* urutan bab sama dengan urutan adegan */
const ORDER = [
    "hero",
    "udara",
    "darat",
    "rudal",
    "laut",
    "balistik",
    "nuklir",
    "berkas",
    "hanggar",
    "akhir"
];
const KEYS = ["jet", "tank", "missile", "sub", "icbm"];
const BLIPS = [3, 5, 2, 5, 4, 7, 7, 3, 3, 2];
/* titik lompat dalam tiap bab (pecahan dari span) */
const JUMP = {
    hero: 0,
    udara: 0.02,
    darat: 0.02,
    rudal: 0.02,
    laut: 0.02,
    balistik: 0.02,
    nuklir: 0,
    berkas: 0.1,
    hanggar: 0.3,
    akhir: 0.65
};
/* semua angka di bawah ini karangan untuk pertunjukan */
const INFO = {
    jet: {
        c: "#7fd8ff",
        nm: "AL-7 Alap-alap",
        cls: "Jet tempur delta",
        r: [
            ["Kecepatan", 92],
            ["Kelincahan", 88],
            ["Daya hancur", 54],
            ["Siluman", 41]
        ]
    },
    tank: {
        c: "#ffab4a",
        nm: "BD-90 Badak",
        cls: "Tank tempur utama",
        r: [
            ["Perlindungan", 90],
            ["Daya hancur", 82],
            ["Kecepatan", 36],
            ["Siluman", 12]
        ]
    },
    missile: {
        c: "#ff5f42",
        nm: "RD-4 Kilat",
        cls: "Rudal jelajah",
        r: [
            ["Kecepatan", 85],
            ["Jangkauan", 64],
            ["Akurasi", 90],
            ["Siluman", 58]
        ]
    },
    sub: {
        c: "#2ff0cc",
        nm: "KS-12 Hiu",
        cls: "Kapal selam rudal",
        r: [
            ["Siluman", 95],
            ["Jangkauan", 88],
            ["Kecepatan", 30],
            ["Daya hancur", 70]
        ]
    },
    icbm: {
        c: "#bda8ff",
        nm: "LX-1 Lintas",
        cls: "Rudal balistik antarbenua",
        r: [
            ["Jangkauan", 100],
            ["Kecepatan", 97],
            ["Daya hancur", 99],
            ["Ketahanan", 46]
        ]
    }
};
const ACT_SOUND = {
    jet: "launch",
    tank: "shot",
    missile: "launch",
    sub: "splash",
    icbm: "launch"
};
/* suara pemicu: [bab, progres, nama] */
const EVENTS = [
    ["udara", 0.84, "launch"],
    ["darat", 0.77, "shot"],
    ["rudal", 0.02, "launch"],
    ["rudal", 0.915, "boom"],
    ["laut", 0.87, "splash"],
    ["balistik", 0.09, "launch"],
    ["nuklir", 0.1, "nuke"]
];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const I4 = M4.identity();

function boot() {
    document.documentElement.classList.toggle("anim", !REDUCED);
    const canvas = $("#gl"),
        loader = $("#loader");
    const small = Math.min(innerWidth, innerHeight) < 600;
    const mobile = small || !FINE;
    let renderer = null;
    try {
        renderer = createRenderer(canvas, {
            mobile,
            particles: small ? 18000 : mobile ? 30000 : 44000
        });
    } catch (err) {
        console.error(err);
    }
    if (!renderer) document.body.classList.add("no-gl");
    else {
        $("#hPart").textContent = fmt.format(renderer.particles);
        canvas.addEventListener("webglcontextlost", e => e.preventDefault());
        canvas.addEventListener("webglcontextrestored", () =>
            location.reload()
        );
    }
    const models = renderer
        ? renderer.models
        : {
              jet: buildJet(),
              tank: buildTank(),
              missile: buildMissile(),
              sub: buildSubmarine(),
              icbm: buildICBM()
          };
    const audio = createAudio();
    const radar = createRadar($("#radar"));

    /* ---------- elemen ---------- */
    const sections = ORDER.map(id => document.getElementById(id));
    const names = sections.map(s => s.dataset.name);
    const rail = $("#rail"),
        menu = $("#menu"),
        menuBtn = $("#menuBtn");
    sections.forEach((s, i) => {
        rail.insertAdjacentHTML(
            "beforeend",
            `<a href="#${s.id}" data-go="${s.id}" aria-label="${names[i]}"><span>${names[i]}</span><b></b></a>`
        );
        $("ol", menu).insertAdjacentHTML(
            "beforeend",
            `<li><a href="#${s.id}" data-go="${s.id}" style="--i:${i}">${names[i]}<small>${String(i).padStart(2, "0")}</small></a></li>`
        );
    });
    const railLinks = $$("a", rail);

    /* judul terpecah */
    const heroChars = $$("#heroTitle .line").flatMap(splitChars);
    $("#heroTitle").setAttribute("aria-label", "Operasi Senjakala");
    const heroScatter = scatter(heroChars, 5);
    const headScatter = {};
    $$(".scat").forEach((h, i) => {
        headScatter[h.closest(".chapter").id] = scatter(splitChars(h), 20 + i);
    });
    const kickers = $$("[data-scr]").map(el => {
        el.dataset.t = el.textContent;
        return el;
    });

    /* langkah per bab */
    const stepBlocks = $$(".steps").map(ol => {
        const items = $$("li", ol),
            segs = document.createElement("div");
        segs.className = "segs";
        segs.innerHTML = "<i></i>".repeat(items.length);
        ol.after(segs);
        return {
            id: ol.closest(".chapter").id,
            items,
            at: items.map(li => +li.dataset.at),
            segs: [...segs.children],
            cur: -1
        };
    });

    /* ---------- berkas unit ---------- */
    const cardsEl = $("#cards");
    cardsEl.innerHTML = KEYS.map((k, i) => {
        const d = INFO[k];
        return `<article class="card" style="--c:${d.c}"><header><span>BERKAS ${i + 1}/${KEYS.length}</span><span class="stamp">FIKSI</span></header>
      <canvas class="sil" aria-hidden="true"></canvas>
      <div><h3>${d.nm}</h3><p>${d.cls}</p></div>
      <div class="viz">${d.r.map(([n, v]) => `<div class="bar" style="--v:${v / 100}"><span>${n}</span><i></i><b>${v}</b></div>`).join("")}</div></article>`;
    }).join("");
    const cardList = $$(".card", cardsEl);
    const dossierPts = {};
    function drawDossier() {
        const dpr = Math.min(devicePixelRatio || 1, 2);
        KEYS.forEach((k, i) => {
            const cv = $(".sil", cardList[i]),
                w = cv.clientWidth,
                h = cv.clientHeight;
            if (!w || !h) return;
            cv.width = Math.round(w * dpr);
            cv.height = Math.round(h * dpr);
            const g = cv.getContext("2d");
            const pts =
                dossierPts[k] ||
                (dossierPts[k] = sampleMesh(models[k], 2800, 40 + i));
            /* jet dilihat dari atas, ICBM dibaringkan, sisanya dari samping */
            const map =
                k === "jet"
                    ? p => [p[0], p[2], p[1]]
                    : k === "icbm"
                      ? p => [p[1], p[0], p[2]]
                      : p => [p[0], -p[1], p[2]];
            const q = [];
            let x0 = 1e9,
                x1 = -1e9,
                y0 = 1e9,
                y1 = -1e9,
                z0 = 1e9,
                z1 = -1e9;
            for (let n = 0; n < pts.length; n += 3) {
                const m = map([pts[n], pts[n + 1], pts[n + 2]]);
                q.push(m);
                x0 = Math.min(x0, m[0]);
                x1 = Math.max(x1, m[0]);
                y0 = Math.min(y0, m[1]);
                y1 = Math.max(y1, m[1]);
                z0 = Math.min(z0, m[2]);
                z1 = Math.max(z1, m[2]);
            }
            const pad = 14 * dpr,
                sc = Math.min(
                    (cv.width - pad * 2) / (x1 - x0),
                    (cv.height - pad * 2) / (y1 - y0)
                );
            const ox = (cv.width - (x1 - x0) * sc) / 2 - x0 * sc,
                oy = (cv.height - (y1 - y0) * sc) / 2 - y0 * sc;
            g.fillStyle = INFO[k].c;
            for (const m of q) {
                g.globalAlpha = 0.25 + (0.75 * (m[2] - z0)) / (z1 - z0 || 1);
                g.fillRect(
                    m[0] * sc + ox,
                    m[1] * sc + oy,
                    1.5 * dpr,
                    1.5 * dpr
                );
            }
            g.globalAlpha = 0.35;
            g.strokeStyle = INFO[k].c;
            g.lineWidth = dpr;
            g.beginPath();
            g.moveTo(0, cv.height - dpr);
            g.lineTo(cv.width, cv.height - dpr);
            g.stroke();
        });
    }

    /* ---------- ukuran dan metrik ---------- */
    let vw = 0,
        vh = 0,
        vhScroll = 0,
        narrow = false,
        docMax = 1,
        textMode = "",
        quality = 1,
        radarOn = false,
        cardW = 0;
    const metrics = {};
    function measure() {
        vw = canvas.clientWidth || innerWidth;
        vh = canvas.clientHeight || innerHeight;
        vhScroll = innerHeight;
        narrow = vw / vhScroll < 0.9;
        const y = scrollY;
        sections.forEach(s => {
            const r = s.getBoundingClientRect(),
                pinH = $(".pin", s).offsetHeight;
            metrics[s.id] = {
                top: r.top + y,
                h: r.height,
                span: Math.max(0, r.height - pinH)
            };
        });
        docMax = Math.max(
            1,
            document.documentElement.scrollHeight - innerHeight
        );
        radarOn = getComputedStyle($("#radar")).display !== "none";
        const w = cardList[0].clientWidth + "x" + cardList[0].clientHeight;
        if (w !== cardW) {
            cardW = w;
            drawDossier();
        }
        if (renderer) {
            const dpr =
                Math.min(devicePixelRatio || 1, mobile ? 1.6 : 1.8) * quality;
            renderer.resize(Math.round(vw * dpr), Math.round(vh * dpr));
            $("#leaders").setAttribute("viewBox", `0 0 ${vw} ${vh}`);
            const mode = narrow ? "tall" : "wide";
            if (mode !== textMode) {
                textMode = mode;
                renderer.setText(narrow ? ["SENJA", "KALA"] : ["SENJAKALA"]);
            }
        }
    }
    const prog = (id, y) => {
        const m = metrics[id];
        return m.span ? clamp((y - m.top) / m.span) : 0;
    };

    /* ---------- hanggar ---------- */
    const lab = {
        from: "jet",
        to: "jet",
        t: 1,
        explode: 0,
        explodeTo: 0,
        mode: "solid",
        yaw: 0,
        pitch: 0,
        vel: 0,
        color: "#b6f36a",
        actT: 99
    };
    function describe() {
        const d = INFO[lab.to];
        $("#act").textContent = UNITS[lab.to].action;
        $("#unitInfo").textContent = d.nm + " · " + d.cls;
    }
    function setUnit(u) {
        if (u === lab.to) return;
        lab.from = lab.t > 0.5 ? lab.to : lab.from;
        lab.to = u;
        lab.t = 0;
        lab.actT = 99;
        $$("#units button").forEach(b =>
            b.setAttribute("aria-pressed", b.dataset.u === u)
        );
        describe();
        audio.play("click");
    }
    $$("#units button").forEach(b =>
        b.addEventListener("click", () => setUnit(b.dataset.u))
    );
    $$("#modes button").forEach(b =>
        b.addEventListener("click", () => {
            lab.mode = b.dataset.m;
            audio.play("beep");
            $$("#modes button").forEach(o =>
                o.setAttribute("aria-pressed", o === b)
            );
        })
    );
    $("#urai").addEventListener("input", e => {
        lab.explodeTo = e.target.value / 100;
        $("#uraiOut").textContent = e.target.value + "%";
    });
    $("#act").addEventListener("click", e => {
        lab.actT = 0;
        audio.play(ACT_SOUND[lab.to]);
        const r = e.currentTarget.getBoundingClientRect();
        shards(
            e.clientX || r.left + r.width / 2,
            e.clientY || r.top + r.height / 2,
            22
        );
    });
    describe();

    const zone = $("#drag");
    let drag = null;
    zone.addEventListener("pointerdown", e => {
        drag = { x: e.clientX, y: e.clientY };
        zone.setPointerCapture(e.pointerId);
    });
    zone.addEventListener("pointermove", e => {
        if (!drag) return;
        const dx = e.clientX - drag.x,
            dy = e.clientY - drag.y;
        lab.yaw += dx * 0.008;
        lab.vel = dx * 0.008;
        if (e.pointerType === "mouse")
            lab.pitch = clamp(lab.pitch + dy * 0.004, -0.5, 0.7);
        drag = { x: e.clientX, y: e.clientY };
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(t =>
        zone.addEventListener(t, () => (drag = null))
    );

    /* ---------- suara, menu, navigasi ---------- */
    $("#soundBtn").addEventListener("click", e => {
        const on = audio.toggle();
        e.currentTarget.setAttribute("aria-pressed", on);
        e.currentTarget.textContent = on ? "Suara: hidup" : "Suara: mati";
        audio.play("click");
    });
    function goY(id) {
        measure();
        const m = metrics[id];
        return Math.ceil(m.top + m.span * (JUMP[id] || 0)) + 2;
    }
    function closeMenu() {
        menu.hidden = true;
        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.textContent = "Menu";
    }
    menuBtn.addEventListener("click", () => {
        if (menu.hidden) {
            menu.hidden = false;
            menuBtn.setAttribute("aria-expanded", "true");
            menuBtn.textContent = "Tutup";
        } else closeMenu();
    });
    addEventListener("keydown", e => {
        if (e.key === "Escape") closeMenu();
    });
    document.addEventListener("click", e => {
        const a = e.target.closest("[data-go]");
        if (!a) return;
        e.preventDefault();
        audio.play("click");
        const id = a.dataset.go,
            ox = e.clientX || innerWidth / 2,
            oy = e.clientY || innerHeight / 2;
        tileWipe(ox, oy, () => {
            closeMenu();
            scrollTo({ top: goY(id), behavior: "instant" });
            smoothY = scrollY;
        });
    });

    /* ---------- pointer ---------- */
    const ptr = { nx: 0, ny: 0, amt: 0, active: 0 };
    function point(e) {
        ptr.nx = (e.clientX / vw) * 2 - 1;
        ptr.ny = 1 - (e.clientY / vh) * 2;
        ptr.active = 1;
    }
    addEventListener("pointermove", point, { passive: true });
    addEventListener("pointerdown", point, { passive: true });
    addEventListener("pointerup", e => {
        if (e.pointerType !== "mouse") ptr.active = 0;
    });
    addEventListener("pointercancel", () => (ptr.active = 0));

    /* ---------- tampilkan bab saat terlihat ---------- */
    const io = new IntersectionObserver(
        entries =>
            entries.forEach(en => {
                if (!en.isIntersecting || en.target.classList.contains("seen"))
                    return;
                en.target.classList.add("seen");
                const k = $("[data-scr]", en.target);
                if (k) scramble(k, k.dataset.t, 800);
                $$("[data-count]", en.target).forEach(el => {
                    if (!el.dataset.done) {
                        el.dataset.done = 1;
                        countUp(el);
                    }
                });
            }),
        { rootMargin: "0px 0px -30% 0px" }
    );
    sections.forEach(s => io.observe(s));
    setupCursor();
    const marquee = $$(".track").map(t => {
        t.innerHTML += t.innerHTML;
        return t;
    });

    /* ---------- label 3D ---------- */
    const svg = $("#leaders"),
        tag = $("#tag"),
        NS = "http://www.w3.org/2000/svg";
    const dotEls = Array.from({ length: 6 }, () => {
        const c = document.createElementNS(NS, "circle");
        svg.append(c);
        return c;
    });
    const brk = document.createElementNS(NS, "path"),
        lead = document.createElementNS(NS, "path");
    svg.append(brk, lead);

    /* ---------- loop ---------- */
    const acc = [0.71, 0.95, 0.42];
    const ctx = { time: 0, odo: 0, spin: 0, models, lab };
    let smoothY = scrollY,
        last = performance.now(),
        travel = 0,
        intro = REDUCED ? 1 : 0,
        vel = 0;
    let curSection = -1,
        accentCss = "",
        hudKey = "",
        countText = "",
        lockText = "",
        hudOpacity = 1;
    let frames = 0,
        fpsT = 0,
        slow = 0,
        tick = 0,
        lastPing = -9;
    const marqueeX = [0, 0],
        par = { x: 0, y: 0 },
        lastP = {};

    /* adegan di antara dua bab, atau di dalam satu bab */
    let labScene = null;
    function sceneOf(id, p) {
        if (id !== "hanggar") return buildScene(id, p, ctx);
        if (!labScene) {
            labScene =
                lab.t < 1
                    ? blend(
                          hanggar(lab.from, ctx),
                          hanggar(lab.to, ctx),
                          lab.t,
                          "unit"
                      )
                    : hanggar(lab.to, ctx);
            labScene.sky = { id: 0, depth: 0, alt: 0, glow: 0 };
        }
        return labScene;
    }
    function stateAt(y) {
        let i = 0;
        while (i < ORDER.length - 1 && y >= metrics[ORDER[i + 1]].top) i++;
        const id = ORDER[i],
            m = metrics[id],
            endY = m.top + m.span;
        if (i < ORDER.length - 1 && y > endY) {
            const next = ORDER[i + 1],
                T = clamp((y - endY) / Math.max(1, metrics[next].top - endY));
            return {
                s: blend(sceneOf(id, 1), sceneOf(next, 0), T, id + ">" + next),
                idx: i,
                T
            };
        }
        return {
            s: sceneOf(id, m.span ? clamp((y - m.top) / m.span) : 0),
            idx: i,
            T: 0
        };
    }
    const toScreen = (vp, p) => {
        const n = M4.project(vp, p);
        return n[2] > 0 ? [((n[0] + 1) / 2) * vw, ((1 - n[1]) / 2) * vh] : null;
    };

    function frame(now) {
        requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        ctx.time += REDUCED ? dt * 0.25 : dt;
        const time = ctx.time;

        const prev = smoothY;
        smoothY = REDUCED ? scrollY : damp(smoothY, scrollY, 7, dt);
        if (Math.abs(smoothY - scrollY) < 0.3) smoothY = scrollY;
        const y = smoothY;
        vel = damp(
            vel,
            dt ? clamp((y - prev) / dt / (vhScroll * 3), -1, 1) : 0,
            8,
            dt
        );
        const speedFx = REDUCED ? 0 : Math.abs(vel);

        $("#progress").style.transform = `scaleX(${clamp(scrollY / docMax)})`;

        /* ----- keadaan adegan ----- */
        labScene = null;
        const hangarIdx = ORDER.indexOf("hanggar");
        lab.t = Math.min(1, lab.t + dt / (REDUCED ? 0.01 : 1.5));
        lab.actT = Math.min(99, lab.actT + dt);
        lab.explode = damp(lab.explode, lab.explodeTo, 6, dt);
        const st = stateAt(y),
            s = st.s,
            idx = st.idx;
        const inHangar = idx === hangarIdx;
        if (!drag) {
            lab.vel = damp(lab.vel, 0, 3, dt);
            lab.yaw += lab.vel * dt * 30;
            if (inHangar) {
                if (!REDUCED) lab.yaw += dt * 0.25;
            } else {
                lab.yaw = damp(lab.yaw, 0, 1.2, dt);
                lab.pitch = damp(lab.pitch, 0, 0.8, dt);
            }
        }
        ctx.odo += dt * (s.speed || 0) * 5;
        ctx.spin += dt * 9;

        /* bab aktif dan warna aksen */
        if (idx !== curSection) {
            curSection = idx;
            $("#where").textContent = names[idx];
            railLinks.forEach((l, i) => l.classList.toggle("on", i === idx));
        }
        for (let k = 0; k < 3; k++) acc[k] = damp(acc[k], s.accent[k], 6, dt);
        const css = `rgb(${acc.map(v => Math.round(v * 255)).join(",")})`;
        if (css !== accentCss) {
            accentCss = css;
            document.documentElement.style.setProperty("--acc", css);
        }

        /* ----- efek DOM terikat scroll ----- */
        if (!REDUCED)
            heroScatter(clamp(y / (vhScroll * 0.75)), Math.min(vw, 900) * 0.55);
        ORDER.forEach((id, i) => {
            const m = metrics[id],
                endY = m.top + m.span,
                next = metrics[ORDER[i + 1]];
            const T =
                next && y > endY
                    ? clamp((y - endY) / Math.max(1, next.top - endY))
                    : 0;
            if (!REDUCED && headScatter[id])
                headScatter[id](clamp(T * 1.6), Math.min(vw, 900) * 0.5);
            const copy = $(".copy", sections[i]);
            if (copy) {
                const o = 1 - seg(T, 0.25, 0.6);
                if (copy._o !== o) {
                    copy._o = o;
                    copy.style.opacity = o;
                    copy.style.pointerEvents = o < 0.3 ? "none" : "";
                }
            }
        });
        stepBlocks.forEach(b => {
            const p = prog(b.id, y);
            let k = 0;
            b.at.forEach((a, i) => {
                if (p >= a - 1e-4) k = i;
            });
            if (k !== b.cur) {
                b.items.forEach((li, i) => li.classList.toggle("on", i === k));
                if (b.cur >= 0 && ORDER[idx] === b.id) audio.play("beep");
                b.cur = k;
            }
            b.segs.forEach((el, i) => {
                const a0 = b.at[i],
                    a1 = b.at[i + 1] ?? 1;
                const v = i < k ? 1 : i === k ? clamp((p - a0) / (a1 - a0)) : 0;
                if (el._v === undefined || Math.abs(el._v - v) > 0.004) {
                    el._v = v;
                    el.style.setProperty("--k", v);
                }
            });
        });

        /* berkas: geser horizontal */
        const bp = prog("berkas", y),
            cards = cardsEl;
        const travelX = Math.max(0, cards.scrollWidth - vw),
            hp = clamp((bp - 0.08) / 0.84);
        cards.style.transform = `translate3d(${-travelX * hp}px,0,0)`;
        $("#barFill").style.transform = `scaleX(${hp})`;
        const mb = metrics.berkas;
        if (y > mb.top - vhScroll && y < mb.top + mb.h) {
            cardList.forEach(c => {
                const center = c.offsetLeft + c.offsetWidth / 2 - travelX * hp,
                    d = clamp((center - vw / 2) / vw, -1, 1);
                c.style.transform = REDUCED
                    ? ""
                    : `rotateY(${-d * 22}deg) translateZ(${-Math.abs(d) * 80}px) rotateZ(${d * 2 + vel * 3}deg)`;
                c.style.setProperty(
                    "--grow",
                    easeOutExpo(
                        clamp(
                            (vw * 1.02 - (center - c.offsetWidth / 2)) /
                                (vw * 0.45)
                        )
                    )
                );
            });
        }

        /* pita berjalan */
        if (!REDUCED)
            marquee.forEach((t, i) => {
                const half = t.scrollWidth / 2 || 1;
                marqueeX[i] += +t.dataset.dir * dt * (60 + Math.abs(vel) * 900);
                marqueeX[i] = ((marqueeX[i] % half) - half) % half;
                t.style.transform = `translateX(${marqueeX[i]}px) skewX(${-vel * 14}deg)`;
            });

        /* ----- suara ----- */
        ORDER.forEach(id => {
            const p = prog(id, y),
                was = lastP[id] ?? p;
            if (ORDER[idx] === id && p - was > 0 && p - was < 0.12)
                EVENTS.forEach(([c, at, name]) => {
                    if (c === id && was < at && p >= at) audio.play(name);
                });
            lastP[id] = p;
        });
        if (s.ping && time - lastPing > 3.2) {
            lastPing = time;
            audio.play("ping");
        }
        if ((tick++ & 7) === 0) audio.bed(...s.audio);

        /* hitung mundur */
        const cd = s.countdown || "";
        if (cd !== countText) {
            countText = cd;
            const el = $("#count");
            el.hidden = !cd;
            el.textContent = cd;
            if (cd) {
                audio.play("beep");
                if (!REDUCED)
                    el.animate(
                        [
                            { transform: "scale(1.5)", opacity: 0 },
                            { transform: "scale(1)", opacity: 1, offset: 0.25 },
                            { transform: "scale(.94)", opacity: 1 }
                        ],
                        { duration: 900 }
                    );
            }
        }

        /* telemetri */
        const h = s.hud;
        if (h && h.length) {
            const key = h[0][0] + h[0][1] + h[1][0] + h[1][1];
            if (key !== hudKey) {
                hudKey = key;
                $("#hL1").textContent = h[0][0];
                $("#hV1").textContent = h[0][1];
                $("#hL2").textContent = h[1][0];
                $("#hV2").textContent = h[1][1];
            }
        }
        if (radarOn && tick & 1) radar(time, css, BLIPS[idx], y * 0.0012);

        if (!renderer || document.hidden) return;

        /* ----- kamera ----- */
        intro = Math.min(1, intro + dt / 2.2);
        const cam = s.cam,
            aspect = vw / vhScroll,
            short = !narrow && vhScroll < 540;
        const fit = narrow
            ? clamp(0.95 / aspect, 1, 2.2)
            : short
              ? 1.22
              : clamp(1.6 / aspect, 1, 1.35);
        par.x = damp(par.x, FINE ? ptr.nx * ptr.active : 0, 3, dt);
        par.y = damp(par.y, FINE ? ptr.ny * ptr.active : 0, 3, dt);
        const dist = cam.dist * fit * (1 + (1 - easeOutExpo(intro)) * 0.35);
        const pitch = clamp(cam.pitch - par.y * 0.05, -0.5, 1.4);
        const yaw =
            cam.yaw +
            par.x * 0.12 +
            (REDUCED ? 0 : Math.sin(time * 0.35) * 0.03);
        const sx = narrow
            ? 0
            : cam.side * (vw > 1500 ? 0.38 : short ? 0.52 : 0.44);
        /* saat footer muncul, angkat adegan supaya tidak menimpa teks */
        const lift =
            (Math.max(0, y - (metrics.akhir.top + metrics.akhir.span)) /
                vhScroll) *
            2;
        const sy = (narrow ? cam.my : short ? -0.04 : 0) + lift;
        const hudOp =
            lift > 0.02 || (ORDER[idx] === "berkas" && st.T < 0.3) ? 0 : 1;
        if (hudOp !== hudOpacity) {
            hudOpacity = hudOp;
            $("#hud").style.opacity = hudOp;
            $("#radar").style.opacity = hudOp;
        }
        const jit = REDUCED ? 0 : (s.shake || 0) * 0.3;
        const cp = Math.cos(pitch);
        const eye = [
            cam.tx + dist * cp * Math.sin(yaw) + Math.sin(time * 61) * jit,
            cam.ty + dist * Math.sin(pitch) + Math.cos(time * 53) * jit,
            cam.tz + dist * cp * Math.cos(yaw)
        ];
        const view = M4.lookAt(eye, [cam.tx, cam.ty, cam.tz], [0, 1, 0]);
        /* sy diukur terhadap tinggi layar yang terlihat, bukan tinggi canvas (bilah alamat HP) */
        const syCanvas = 1 - ((1 - sy) * vhScroll) / vh;
        const fov = (38 * Math.PI) / 180;
        const vp = M4.mul(
            M4.perspective(fov, vw / vh, 0.1, 400, sx, syCanvas),
            view
        );
        travel += dt * (s.travel || 0) * (1 + speedFx * 3);

        /* ----- susun bingkai untuk renderer ----- */
        const sk =
            s.sky.a === undefined
                ? {
                      a: s.sky.id,
                      b: s.sky.id,
                      t: 0,
                      depth: s.sky.depth,
                      alt: s.sky.alt,
                      glow: s.sky.glow
                  }
                : s.sky;
        const w = s.swarm;
        let swarm = null;
        if (w && w.alpha > 0.004) {
            const named = w.from !== undefined;
            swarm = {
                from: SHAPES[named ? w.from : s.main],
                to: SHAPES[named ? w.to : s.main],
                t: named ? w.t : 1,
                mA: named ? w.mA : I4,
                mB: named ? w.mB : I4,
                alpha: w.alpha,
                color: acc,
                pointer: [ptr.nx, ptr.ny],
                pointerAmt: ptr.amt
            };
        }
        ptr.amt = damp(ptr.amt, ptr.active && !REDUCED ? 1 : 0, 6, dt);
        const fx = s.fx,
            calm = REDUCED ? 0 : 1;
        renderer.render({
            vp,
            invVP: M4.invert(vp),
            eye,
            time,
            fov,
            accent: acc,
            sky: { ...sk, travel },
            light: s.light,
            ground: s.ground,
            lines: s.lines,
            emitters: s.emitters,
            swarm,
            cloud: s.cloud,
            actors: s.actors.map(a => ({
                model: a.model,
                matrix: M4.compose(a.pos, a.rot, a.s),
                u: a.u
            })),
            post: {
                ab: (fx.ab + speedFx * 0.8) * calm,
                flash: fx.flash * calm,
                shock: fx.shock * calm,
                glitch: fx.glitch * calm,
                water: fx.water,
                waterA: fx.waterA,
                vision: s.vision || 0,
                center: [0.5 + sx / 2, 0.5 + syCanvas / 2]
            }
        });

        /* ----- penanda kunci sasaran ----- */
        const L = s.lock;
        if (L && L.alpha > 0.01) {
            svg.style.opacity = tag.style.opacity = L.alpha;
            let on = null;
            dotEls.forEach((c, i) => {
                const pt = L.points[i],
                    sp = pt && toScreen(vp, pt.p);
                c.style.display = sp ? "" : "none";
                if (!sp) return;
                c.setAttribute("cx", sp[0]);
                c.setAttribute("cy", sp[1]);
                c.setAttribute("r", pt.on ? (L.big ? 3 : 6) : 2.5);
                if (pt.on) on = { sp, pt };
            });
            if (on) {
                const [px, py] = on.sp,
                    r = L.big ? lerp(70, 26, L.alpha) : 15,
                    c = r * 0.4;
                brk.setAttribute(
                    "d",
                    `M${px - r} ${py - r + c}V${py - r}H${px - r + c}M${px + r - c} ${py - r}H${px + r}V${py - r + c}M${px + r} ${py + r - c}V${py + r}H${px + r - c}M${px - r + c} ${py + r}H${px - r}V${py + r - c}`
                );
                if (on.pt.text !== lockText) {
                    lockText = on.pt.text;
                    tag.textContent = lockText;
                }
                const tw = tag.offsetWidth,
                    tx = clamp(px + (narrow ? 26 : 56), 12, vw - tw - 14),
                    ty = clamp(py - (narrow ? 50 : 62), 64, vhScroll - 60);
                tag.style.left = tx + "px";
                tag.style.top = ty + "px";
                lead.setAttribute(
                    "d",
                    `M${px + r} ${py - r}L${tx - 4} ${ty + 12}H${tx}`
                );
            } else {
                brk.removeAttribute("d");
                lead.removeAttribute("d");
            }
        } else {
            svg.style.opacity = tag.style.opacity = 0;
        }

        /* fps dan kualitas adaptif */
        frames++;
        fpsT += dt;
        if (fpsT >= 1) {
            const fps = Math.round(frames / fpsT);
            $("#hFps").textContent = fps;
            slow = fps < 34 ? slow + 1 : 0;
            if (slow >= 3 && quality > 0.55) {
                quality *= 0.8;
                slow = 0;
                measure();
            }
            frames = 0;
            fpsT = 0;
        }
    }

    let rz;
    const later = () => {
        clearTimeout(rz);
        rz = setTimeout(measure, 120);
    };
    addEventListener("resize", later);
    addEventListener("orientationchange", () => setTimeout(measure, 300));
    if (window.ResizeObserver) new ResizeObserver(later).observe(document.body);

    measure();
    requestAnimationFrame(frame);

    /* font selesai dimuat -> sampel ulang teks partikel */
    if (document.fonts)
        document.fonts.ready.then(() => {
            textMode = "";
            measure();
        });
    const start = document.getElementById(location.hash.slice(1));
    if (start && ORDER.includes(start.id)) {
        scrollTo(0, goY(start.id));
        smoothY = scrollY;
    }

    /* layar muat */
    if (!REDUCED) {
        loader.hidden = false;
        const pct = $("#pct"),
            t0 = performance.now();
        (function step(now) {
            const p = clamp((now - t0) / 850);
            pct.textContent = Math.round(p * 100);
            if (p < 1) return requestAnimationFrame(step);
            intro = 0;
            loader.classList.add("done");
            setTimeout(() => (loader.hidden = true), 750);
        })(t0);
    }
}
boot();
