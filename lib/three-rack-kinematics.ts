import * as THREE from "three";
import type { PublicRackItem, PublicStageMode } from "@/types/reactbits";

export interface RackKinematicsParams {
    slotsGroup: THREE.Group;
    items: readonly PublicRackItem[];
    selectedId: string | null;
    hoveredSlotIdx: number | null;
    mode: PublicStageMode;
    sliderIndex: number;
    isLoading: boolean;
    isDesktop: boolean;
    prefersReducedMotion: boolean;
    elapsed: number;
    parallax: { x: number; y: number };
}

export function stepRackSlotsAnimation(params: RackKinematicsParams) {
    const {
        slotsGroup, items, selectedId, hoveredSlotIdx, mode,
        sliderIndex, isLoading, isDesktop, prefersReducedMotion, elapsed, parallax,
    } = params;
    const total = items.length;
    const hasSelection = Boolean(selectedId);

    items.forEach((item, idx) => {
        const slot = slotsGroup.getObjectByName(`rack_slot_${idx}`);
        if (!slot) return;

        const isPickedUp = selectedId === item.id;
        const isHovered = hoveredSlotIdx === idx && !isPickedUp;
        const phase = (slot.userData.phase as number) ?? idx;
        const tiltZ = (slot.userData.tiltZ as number) ?? 0;

        let tx = 0, ty = 0.05, tz = 0, rx = 0, ry = 0, rz = 0, sc = 1;

        if (isPickedUp) {
            tx = isDesktop ? -1.45 : 0;
            ty = isDesktop ? 0.16 : 0.35;
            tz = isDesktop ? 2.55 : 2.1;
            rx = prefersReducedMotion ? -0.04 : -0.04 + parallax.y * 0.16;
            ry = prefersReducedMotion ? 0.14 : 0.14 + parallax.x * 0.28;
            sc = isDesktop ? 1.24 : 1.06;
        } else if (mode === "slider") {
            // Wrapped shortest circular delta so the 3D slider loops seamlessly
            let delta = idx - sliderIndex;
            if (total > 2) {
                if (delta > total / 2) delta -= total;
                if (delta < -total / 2) delta += total;
            }
            const absDelta = Math.abs(delta);
            const spacing = 2.2;
            tx = delta * spacing;

            // Snap wrapped edge items behind the stage instead of crossing the center camera
            if (total > 3 && Math.abs(tx - slot.position.x) > total * spacing * 0.65) {
                slot.position.x = tx + Math.sign(tx) * 0.9;
                slot.position.z = -3.2;
            }

            const slideVel = Math.max(-1, Math.min(1, (tx - slot.position.x) * 0.35));
            const waveSpeed = isLoading ? 4.2 : 1.7;
            const waveY = prefersReducedMotion ? 0 : Math.sin(elapsed * waveSpeed + phase * 1.15) * (absDelta === 0 ? 0.11 : 0.075);
            const arcDepth = Math.min(absDelta * absDelta, 9) * 0.15;

            ty = (absDelta === 0 ? 0.28 : -Math.min(absDelta, 3) * 0.05) + waveY + Math.abs(slideVel) * 0.14 + (isHovered ? 0.25 : 0);
            tz = (absDelta === 0 ? 1.32 : 0.28 - absDelta * 0.6 - arcDepth) + (isHovered ? 0.42 : 0) - (hasSelection ? 2.15 : 0);

            if (absDelta === 0) {
                // Active center showcase turntable motion
                ry = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.95) * 0.26;
                rx = isHovered ? -0.09 : prefersReducedMotion ? 0 : Math.cos(elapsed * 1.15) * 0.055;
            } else {
                ry = -delta * 0.38 + (prefersReducedMotion ? 0 : Math.sin(elapsed * 0.85 + phase) * 0.09);
                rx = isHovered ? -0.08 : prefersReducedMotion ? 0 : Math.cos(elapsed * 0.9 + phase) * 0.04;
            }

            // Kinetic banking tilt along the slide direction
            rz = prefersReducedMotion ? 0 : -slideVel * 0.16 + Math.sin(elapsed * 0.7 + phase) * 0.025;
            sc = hasSelection ? 0.76 : absDelta === 0 ? (isHovered ? 1.16 : 1.1) : Math.max(0.7, 0.95 - absDelta * 0.09);
        } else {
            const bx = (slot.userData.orbitX as number) ?? 0;
            const by = (slot.userData.orbitY as number) ?? 0.1;
            const bz = (slot.userData.orbitZ as number) ?? 0;
            const drift = prefersReducedMotion ? 0 : elapsed * 0.22;
            const cosA = Math.cos(drift), sinA = Math.sin(drift);
            tx = (bx * cosA - bz * sinA) * (hasSelection ? 1.25 : 1);
            ty = by + (prefersReducedMotion ? 0 : Math.sin(elapsed * 1.35 + phase) * 0.16) + (isHovered ? 0.26 : 0);
            tz = bx * sinA + bz * cosA + (isHovered ? 0.55 : 0) - (hasSelection ? 2.2 : 0);
            ry = prefersReducedMotion ? 0 : Math.sin(elapsed * 0.7 + phase) * 0.36;
            rx = isHovered ? -0.08 : prefersReducedMotion ? 0 : Math.cos(elapsed * 0.85 + phase) * 0.07;
            rz = isHovered ? 0 : tiltZ;
            sc = hasSelection ? 0.72 : isHovered ? 1.14 : 0.96;
        }

        const k = isPickedUp ? 0.12 : 0.095;
        slot.position.x += (tx - slot.position.x) * k;
        slot.position.y += (ty - slot.position.y) * k;
        slot.position.z += (tz - slot.position.z) * k;
        slot.rotation.x += (rx - slot.rotation.x) * k;
        slot.rotation.y += (ry - slot.rotation.y) * k;
        slot.rotation.z += (rz - slot.rotation.z) * k;
        slot.scale.setScalar(slot.scale.x + (sc - slot.scale.x) * k);
    });
}
