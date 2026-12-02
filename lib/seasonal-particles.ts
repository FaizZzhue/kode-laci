export type SeasonMode = "snow" | "fall";

export interface SeasonalParticle {
    x: number;
    y: number;
    size: number;
    speedY: number;
    driftX: number;
    phase: number;
    swayAmp: number;
    swaySpeed: number;
    angle: number;
    spin: number;
    alpha: number;
    color: string;
}

const FALL_PALETTE = ["#c2410c", "#d97706", "#b45309", "#dc6838", "#9a3412"] as const;
const SNOW_PALETTE = ["#f8fafc", "#e2e8f0", "#dbeafe"] as const;

export function createSeasonalParticles(width: number, height: number, mode: SeasonMode): SeasonalParticle[] {
    const isCompact = width < 768;
    const count = mode === "snow" ? (isCompact ? 34 : 58) : (isCompact ? 16 : 28);
    const palette = mode === "snow" ? SNOW_PALETTE : FALL_PALETTE;

    return Array.from({ length: count }, (_, idx) => {
        const depth = 0.45 + Math.random() * 0.55;
        return {
            x: Math.random() * width,
            y: Math.random() * height,
            size: mode === "snow" ? (1.1 + depth * 2.3) : (5.5 + depth * 5.2),
            speedY: mode === "snow" ? (0.32 + depth * 0.85) : (0.45 + depth * 0.8),
            driftX: mode === "snow" ? (Math.random() - 0.5) * 0.28 : 0.18 + Math.random() * 0.35,
            phase: Math.random() * Math.PI * 2,
            swayAmp: mode === "snow" ? 0.35 + depth * 0.45 : 0.7 + depth * 0.9,
            swaySpeed: mode === "snow" ? 0.6 + Math.random() * 0.6 : 0.8 + Math.random() * 0.7,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 0.032,
            alpha: mode === "snow" ? (0.2 + depth * 0.46) : (0.28 + depth * 0.34),
            color: palette[idx % palette.length],
        };
    });
}

function drawAutumnLeaf(ctx: CanvasRenderingContext2D, p: SeasonalParticle, elapsed: number) {
    const flutter = 0.55 + Math.abs(Math.cos(elapsed * 1.4 + p.phase)) * 0.45;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.scale(1, flutter);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;

    const s = p.size;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.78, -s * 0.45, s * 0.72, s * 0.52, 0, s);
    ctx.bezierCurveTo(-s * 0.72, s * 0.52, -s * 0.78, -s * 0.45, 0, -s);
    ctx.fill();

    // Subtle central leaf vein
    ctx.strokeStyle = "rgba(255, 248, 235, 0.35)";
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.72);
    ctx.lineTo(0, s * 0.85);
    ctx.stroke();
    ctx.restore();
}

function drawSnowflake(ctx: CanvasRenderingContext2D, p: SeasonalParticle) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

export function stepAndDrawSeasonalParticles(
    ctx: CanvasRenderingContext2D,
    particles: SeasonalParticle[],
    width: number,
    height: number,
    mode: SeasonMode,
    elapsed: number
) {
    ctx.clearRect(0, 0, width, height);

    for (const p of particles) {
        p.y += p.speedY;
        p.x += p.driftX + Math.sin(elapsed * p.swaySpeed + p.phase) * p.swayAmp;
        p.angle += p.spin;

        const pad = p.size * 2 + 8;
        if (p.y > height + pad) {
            p.y = -pad;
            p.x = Math.random() * width;
        }
        if (p.x > width + pad) p.x = -pad;
        else if (p.x < -pad) p.x = width + pad;

        if (mode === "snow") drawSnowflake(ctx, p);
        else drawAutumnLeaf(ctx, p, elapsed);
    }
}
