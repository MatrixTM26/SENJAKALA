/* Radar mini 2D di sudut layar */
export function createRadar(canvas) {
    const g = canvas.getContext("2d");
    const S = canvas.width,
        C = S / 2;
    const blips = Array.from({ length: 7 }, (_, i) => ({
        a: (i * 2.39) % (Math.PI * 2),
        r: 0.25 + ((i * 0.37) % 0.65)
    }));
    return (time, accent, density, drift) => {
        g.clearRect(0, 0, S, S);
        g.strokeStyle = accent;
        g.fillStyle = accent;
        g.lineWidth = 1;
        g.globalAlpha = 0.35;
        for (const k of [0.33, 0.66, 0.98]) {
            g.beginPath();
            g.arc(C, C, C * k - 1, 0, Math.PI * 2);
            g.stroke();
        }
        g.beginPath();
        g.moveTo(C, 2);
        g.lineTo(C, S - 2);
        g.moveTo(2, C);
        g.lineTo(S - 2, C);
        g.stroke();
        const sweep = (time * 1.7) % (Math.PI * 2);
        for (let i = 0; i < 18; i++) {
            g.globalAlpha = 0.28 * (1 - i / 18);
            g.beginPath();
            g.moveTo(C, C);
            g.arc(C, C, C - 3, sweep - (i + 1) * 0.07, sweep - i * 0.07);
            g.fill();
        }
        blips.slice(0, density).forEach((b, i) => {
            const a = b.a + drift * (i % 2 ? 0.6 : -0.4);
            const since =
                (((sweep - a) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
            g.globalAlpha = Math.max(0.08, 1 - since / 3.5);
            g.fillRect(
                C + Math.cos(a) * b.r * C - 2,
                C + Math.sin(a) * b.r * C - 2,
                4,
                4
            );
        });
        g.globalAlpha = 1;
    };
}
