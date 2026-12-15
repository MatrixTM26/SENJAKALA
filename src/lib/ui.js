/* Animasi dan interaksi DOM */
import { clamp, lerp, rng, easeOutExpo } from "./math.js";

export const $ = (s, c = document) => c.querySelector(s);
export const $$ = (s, c = document) => [...c.querySelectorAll(s)];
export const REDUCED = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;
export const FINE = window.matchMedia("(pointer: fine)").matches;
export const fmt = new Intl.NumberFormat("id-ID");

/* pecah teks jadi huruf; kata tetap utuh saat baris membungkus */
export function splitChars(el) {
    const text = el.textContent.trim();
    el.setAttribute("aria-label", text);
    el.textContent = "";
    const chars = [];
    text.split(/\s+/).forEach((w, wi) => {
        if (wi) el.append(" ");
        const word = document.createElement("span");
        word.className = "word";
        word.setAttribute("aria-hidden", "true");
        for (const c of w) {
            const s = document.createElement("span");
            s.className = "ch";
            s.textContent = c;
            s.style.setProperty("--i", chars.length);
            word.append(s);
            chars.push(s);
        }
        el.append(word);
    });
    return chars;
}

export function scatter(chars, seed) {
    const R = rng(seed);
    const vec = chars.map((_, i) => ({
        x: (i - (chars.length - 1) / 2) * 0.16 + (R() - 0.5),
        y: (R() - 0.5) * 1.4,
        r: (R() - 0.5) * 400,
        s: 0.4 + R() * 2
    }));
    let last = -1;
    return (p, spread) => {
        if (Math.abs(p - last) < 0.002) return;
        last = p;
        chars.forEach((c, i) => {
            const v = vec[i],
                e = p * p;
            c.style.transform =
                p <= 0.001
                    ? ""
                    : `translate(${v.x * e * spread}px, ${v.y * e * spread}px) rotate(${v.r * e}deg) scale(${lerp(1, v.s, e)})`;
            c.style.opacity =
                p <= 0.001 ? "" : String(clamp(1 - (p - 0.45) / 0.55));
        });
    };
}

/* efek dekripsi: huruf acak mengunci satu per satu */
const GLYPHS = "ABCDEFGHJKLMNPRSTUVXYZ0123456789#%/<>";
export function scramble(el, text, ms = 700) {
    cancelAnimationFrame(el._raf);
    if (REDUCED) {
        el.textContent = text;
        return;
    }
    const t0 = performance.now();
    (function step(now) {
        const p = clamp((now - t0) / ms),
            locked = Math.floor(p * text.length);
        el.textContent = [...text]
            .map((c, i) =>
                i < locked || c === " "
                    ? c
                    : GLYPHS[(Math.random() * GLYPHS.length) | 0]
            )
            .join("");
        if (p < 1) el._raf = requestAnimationFrame(step);
        else el.textContent = text;
    })(t0);
}

/* serpihan DOM saat tombol ditekan */
export function shards(x, y, n = 20) {
    if (REDUCED) return;
    for (let i = 0; i < n; i++) {
        const s = document.createElement("i");
        s.className = "shard";
        s.style.left = x + "px";
        s.style.top = y + "px";
        s.style.clipPath = i % 3 ? "polygon(50% 0, 100% 100%, 0 80%)" : "none";
        document.body.append(s);
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.5,
            d = 60 + Math.random() * 140;
        s.animate(
            [
                { transform: "translate(-50%,-50%) scale(1.3)", opacity: 1 },
                {
                    transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d + 60}px) rotate(${(Math.random() - 0.5) * 720}deg) scale(0)`,
                    opacity: 0.2
                }
            ],
            {
                duration: 600 + Math.random() * 500,
                easing: "cubic-bezier(.12,.8,.3,1)"
            }
        ).onfinish = () => s.remove();
    }
}

/* transisi ubin: menutup dari titik klik, lompat, lalu membuka */
let wiping = false;
export function tileWipe(ox, oy, midpoint) {
    if (REDUCED) {
        midpoint();
        return;
    }
    if (wiping) return;
    wiping = true;
    const el = $("#wipe"),
        W = innerWidth,
        H = innerHeight;
    const size = Math.max(70, Math.min(W, H) / 7),
        cols = Math.ceil(W / size),
        rows = Math.ceil(H / size);
    el.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
    el.style.gridTemplateRows = `repeat(${rows}, 1fr)`;
    el.innerHTML = "<i></i>".repeat(cols * rows);
    const tiles = [...el.children];
    const dist = tiles.map((_, i) =>
        Math.hypot(
            (((i % cols) + 0.5) * W) / cols - ox,
            ((Math.floor(i / cols) + 0.5) * H) / rows - oy
        )
    );
    const max = Math.max(...dist) || 1;
    const run = (from, to) =>
        Promise.all(
            tiles.map(
                (t, i) =>
                    t.animate([{ transform: from }, { transform: to }], {
                        duration: 320,
                        delay: (dist[i] / max) * 260,
                        easing: "cubic-bezier(.7,0,.2,1)",
                        fill: "both"
                    }).finished
            )
        );
    run("scale(0) rotate(90deg)", "scale(1.02) rotate(0deg)")
        .then(() => {
            midpoint();
            return run("scale(1.02) rotate(0deg)", "scale(0) rotate(-90deg)");
        })
        .catch(() => {})
        .finally(() => {
            el.innerHTML = "";
            wiping = false;
        });
}

export function countUp(el) {
    const to = +el.dataset.count;
    if (REDUCED) {
        el.textContent = fmt.format(to);
        return;
    }
    const t0 = performance.now();
    (function step(now) {
        const p = clamp((now - t0) / 1400);
        el.textContent = fmt.format(Math.round(to * easeOutExpo(p)));
        if (p < 1) requestAnimationFrame(step);
    })(t0);
}

/* kursor bidik dan tombol magnetik (hanya mouse) */
export function setupCursor() {
    const c = $("#cursor");
    if (!FINE || REDUCED) return;
    let x = -100,
        y = -100,
        cx = x,
        cy = y;
    addEventListener(
        "pointermove",
        e => {
            x = e.clientX;
            y = e.clientY;
            c.style.opacity = 1;
            c.classList.toggle("hot", !!e.target.closest("a,button,input"));
        },
        { passive: true }
    );
    document.addEventListener("pointerleave", () => (c.style.opacity = 0));
    (function loop() {
        cx += (x - cx) * 0.25;
        cy += (y - cy) * 0.25;
        c.style.transform = `translate(${cx}px, ${cy}px)`;
        requestAnimationFrame(loop);
    })();
    $$(".mag").forEach(b => {
        b.addEventListener("pointermove", e => {
            const r = b.getBoundingClientRect();
            b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.25}px ${(e.clientY - r.top - r.height / 2) * 0.35}px`;
        });
        b.addEventListener("pointerleave", () => (b.style.translate = ""));
    });
}
