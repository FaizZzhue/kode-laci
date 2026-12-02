"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import {
    createSeasonalParticles, stepAndDrawSeasonalParticles, type SeasonMode,
} from "@/lib/seasonal-particles";

export function SeasonalAmbient() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const { resolvedTheme } = useTheme();
    const mode: SeasonMode | null =
        resolvedTheme === "dark" ? "snow" : resolvedTheme === "light" ? "fall" : null;

    useEffect(() => {
        if (!mode) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let width = window.innerWidth;
        let height = window.innerHeight;
        let particles = createSeasonalParticles(width, height, mode);

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            particles = createSeasonalParticles(width, height, mode);
        };

        resize();
        window.addEventListener("resize", resize);

        let rafId = 0;
        let isHidden = document.hidden;
        const startTime = performance.now();

        const handleVisibility = () => { isHidden = document.hidden; };
        document.addEventListener("visibilitychange", handleVisibility);

        const animate = (now: number) => {
            rafId = requestAnimationFrame(animate);
            if (isHidden) return;
            stepAndDrawSeasonalParticles(ctx, particles, width, height, mode, (now - startTime) * 0.001);
        };

        rafId = requestAnimationFrame(animate);

        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener("resize", resize);
            document.removeEventListener("visibilitychange", handleVisibility);
            ctx.clearRect(0, 0, width, height);
        };
    }, [mode]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-30 h-full w-full"
        />
    );
}
