"use client";

import { useRef, useState } from "react";
import {
    motion,
    useMotionTemplate,
    useMotionValue,
    useReducedMotion,
    useSpring,
    useTransform,
} from "framer-motion";
import { TILTED_CARD_SPRING } from "@/constants/reactbits";
import { cn } from "@/lib/utils";
import type { TiltedCardProps } from "@/types/reactbits";

export function TiltedCard({
    children,
    className = "",
    captionText,
    rotateAmplitude = 7,
    scaleOnHover = 1.015,
    showTooltip = false,
    glareMaxOpacity = 0.16,
}: TiltedCardProps) {
    const ref = useRef<HTMLDivElement | null>(null);
    const shouldReduceMotion = useReducedMotion();

    const mouseX = useMotionValue(0.5);
    const mouseY = useMotionValue(0.5);
    const tooltipX = useMotionValue(0);
    const tooltipY = useMotionValue(0);

    const rawRotateX = useTransform(mouseY, [0, 1], [rotateAmplitude, -rotateAmplitude]);
    const rawRotateY = useTransform(mouseX, [0, 1], [-rotateAmplitude, rotateAmplitude]);

    const rotateX = useSpring(rawRotateX, TILTED_CARD_SPRING);
    const rotateY = useSpring(rawRotateY, TILTED_CARD_SPRING);
    const scale = useSpring(1, TILTED_CARD_SPRING);
    const glareOpacity = useSpring(0, TILTED_CARD_SPRING);
    const tooltipOpacity = useSpring(0, TILTED_CARD_SPRING);

    const glareX = useTransform(mouseX, [0, 1], [0, 100]);
    const glareY = useTransform(mouseY, [0, 1], [0, 100]);
    const glareBackground = useMotionTemplate`radial-gradient(380px circle at ${glareX}% ${glareY}%, rgba(255, 255, 255, ${glareMaxOpacity}), transparent 62%)`;

    const rotateFigcaption = useSpring(0, { stiffness: 320, damping: 28, mass: 1 });
    const [lastOffsetY, setLastOffsetY] = useState(0);

    function handleMouseMove(event: React.MouseEvent<HTMLDivElement>) {
        if (!ref.current) return;

        const rect = ref.current.getBoundingClientRect();
        const relX = Math.min(Math.max((event.clientX - rect.left) / (rect.width || 1), 0), 1);
        const relY = Math.min(Math.max((event.clientY - rect.top) / (rect.height || 1), 0), 1);

        if (!shouldReduceMotion) {
            mouseX.set(relX);
            mouseY.set(relY);
        }

        const localX = event.clientX - rect.left;
        const localY = event.clientY - rect.top;
        tooltipX.set(localX);
        tooltipY.set(localY);

        const offsetY = localY - rect.height / 2;
        rotateFigcaption.set(-(offsetY - lastOffsetY) * 0.35);
        setLastOffsetY(offsetY);
    }

    function handleMouseEnter() {
        if (!shouldReduceMotion) {
            scale.set(scaleOnHover);
        }
        glareOpacity.set(1);
        tooltipOpacity.set(1);
    }

    function handleMouseLeave() {
        mouseX.set(0.5);
        mouseY.set(0.5);
        scale.set(1);
        glareOpacity.set(0);
        tooltipOpacity.set(0);
        rotateFigcaption.set(0);
    }

    return (
        <div
            ref={ref}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className={cn("relative [perspective:950px]", className)}
        >
            <motion.div
                style={{
                    rotateX: shouldReduceMotion ? 0 : rotateX,
                    rotateY: shouldReduceMotion ? 0 : rotateY,
                    scale,
                }}
                className="relative h-full w-full [transform-style:preserve-3d]"
            >
                {children}

                {/* Specular Glare Overlay mengikuti kursor */}
                <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-20 rounded-xl"
                    style={{
                        opacity: glareOpacity,
                        background: glareBackground,
                    }}
                />

                {showTooltip && captionText && (
                    <motion.figcaption
                        style={{
                            x: tooltipX,
                            y: tooltipY,
                            opacity: tooltipOpacity,
                            rotate: rotateFigcaption,
                        }}
                        className="pointer-events-none absolute top-0 left-0 z-30 hidden -translate-y-8 rounded-md border border-border bg-popover/95 px-2.5 py-1 font-mono text-[11px] font-medium text-popover-foreground shadow-sm backdrop-blur-xs sm:block"
                    >
                        {captionText}
                    </motion.figcaption>
                )}
            </motion.div>
        </div>
    );
}
