"use client";

import { useRef } from "react";
import { useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { SNIPPET_CARD_SPRING } from "@/constants/reactbits";

export function useCardTilt(isExpanded: boolean) {
    const cardRef = useRef<HTMLDivElement | null>(null);
    const shouldReduceMotion = useReducedMotion();
    const tiltEnabled = !shouldReduceMotion && !isExpanded;

    const mouseX = useMotionValue(0.5);
    const mouseY = useMotionValue(0.5);
    const rotateX = useSpring(useTransform(mouseY, [0, 1], [4.5, -4.5]), SNIPPET_CARD_SPRING);
    const rotateY = useSpring(useTransform(mouseX, [0, 1], [-4.5, 4.5]), SNIPPET_CARD_SPRING);
    const sheenOpacity = useSpring(0, SNIPPET_CARD_SPRING);
    const sheenX = useTransform(mouseX, [0, 1], [0, 100]);
    const sheenY = useTransform(mouseY, [0, 1], [0, 100]);
    const sheenBg = useMotionTemplate`radial-gradient(280px circle at ${sheenX}% ${sheenY}%, color-mix(in srgb, var(--primary) 11%, transparent), transparent 65%)`;

    function handleMouseMove(event: React.MouseEvent<HTMLDivElement>) {
        if (!tiltEnabled || !cardRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        mouseX.set(Math.min(Math.max((event.clientX - rect.left) / (rect.width || 1), 0), 1));
        mouseY.set(Math.min(Math.max((event.clientY - rect.top) / (rect.height || 1), 0), 1));
    }

    function handleMouseEnter() {
        if (tiltEnabled) sheenOpacity.set(1);
    }

    function handleMouseLeave() {
        mouseX.set(0.5);
        mouseY.set(0.5);
        sheenOpacity.set(0);
    }

    return {
        cardRef, shouldReduceMotion, tiltEnabled,
        rotateX, rotateY, sheenOpacity, sheenBg,
        handleMouseMove, handleMouseEnter, handleMouseLeave,
    };
}
