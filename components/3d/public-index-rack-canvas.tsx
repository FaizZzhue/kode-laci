"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useTheme } from "next-themes";
import { PUBLIC_RACK_STANDBY_ITEMS } from "@/constants/reactbits";
import { buildRackCartridgeSlot, findRackSlotIndex, syncIndexRackTheme } from "@/lib/three-index-rack";
import {
    createStudioScene, disposeObjectTree, disposeStudioScene, syncStudioTheme, type StudioSceneHandle,
} from "@/lib/three-studio";
import { cn, getLanguageLabel } from "@/lib/utils";
import type { HoveredRackHUD, PublicIndexRackCanvasProps, PublicRackItem, PublicStageMode } from "@/types/reactbits";

type RackRig = { studio: StudioSceneHandle; rackRoot: THREE.Group; slotsGroup: THREE.Group };

export function PublicIndexRackCanvas(props: PublicIndexRackCanvasProps) {
    const { items, selectedItemId, mode, sliderIndex, onSelectItem, isLoading = false, className = "" } = props;

    const containerRef = useRef<HTMLDivElement | null>(null);
    const rigRef = useRef<RackRig | null>(null);

    const displayItems = items.length > 0 ? items : PUBLIC_RACK_STANDBY_ITEMS;
    const displayKey = displayItems.map((it) => `${it.id}:${it.title}:${it.language}:${it.slug ?? ""}`).join("|");

    const itemsRef = useRef<readonly PublicRackItem[]>(displayItems);
    const selectedIdRef = useRef<string | null>(selectedItemId);
    const modeRef = useRef<PublicStageMode>(mode);
    const sliderIndexRef = useRef<number>(sliderIndex);
    const isLoadingRef = useRef<boolean>(isLoading);
    const onSelectRef = useRef(onSelectItem);

    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";

    const [webglSupported, setWebglSupported] = useState(true);
    const [hoveredHud, setHoveredHud] = useState<HoveredRackHUD | null>(null);

    useEffect(() => { onSelectRef.current = onSelectItem; }, [onSelectItem]);

    useEffect(() => {
        selectedIdRef.current = selectedItemId;
        modeRef.current = mode;
        sliderIndexRef.current = sliderIndex;
        isLoadingRef.current = isLoading;
        if (rigRef.current) syncIndexRackTheme(rigRef.current.rackRoot, itemsRef.current, selectedItemId, isDark);
    }, [selectedItemId, mode, sliderIndex, isLoading, isDark]);

    useEffect(() => {
        itemsRef.current = displayItems;
        const rig = rigRef.current;
        if (!rig) return;

        disposeObjectTree(rig.slotsGroup);
        rig.slotsGroup.clear();
        displayItems.forEach((item, index) => {
            const slot = buildRackCartridgeSlot(item, index, displayItems.length, isDark);
            slot.position.y = -0.9;
            slot.scale.setScalar(0.75);
            rig.slotsGroup.add(slot);
        });
        // Rebuild slots only when serialized item metadata changes; theme updates sync in their own effect.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [displayKey]);

    useEffect(() => {
        const rig = rigRef.current;
        if (!rig) return;
        syncStudioTheme(rig.studio, isDark);
        syncIndexRackTheme(rig.rackRoot, itemsRef.current, selectedIdRef.current, isDark);
    }, [isDark]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const studio = createStudioScene({
            container, isDark, fov: 36, cameraPos: [0, 1.35, 6.4], controlsTarget: [0, 0.05, 0],
            minPolarAngle: Math.PI / 3.8, maxPolarAngle: Math.PI / 1.92,
            floorY: -1.25, gridSize: 15.5, shadowExtent: 5.4,
        });

        if (!studio) {
            queueMicrotask(() => setWebglSupported(false));
            return;
        }

        const rackRoot = new THREE.Group();
        const slotsGroup = new THREE.Group();
        rackRoot.add(slotsGroup);
        studio.stageGroup.add(rackRoot);

        itemsRef.current.forEach((item, index) => {
            slotsGroup.add(buildRackCartridgeSlot(item, index, itemsRef.current.length, isDark));
        });

        rigRef.current = { studio, rackRoot, slotsGroup };

        const resize = () => {
            const w = container.clientWidth || 1;
            const h = container.clientHeight || 1;
            studio.camera.aspect = w / h;
            studio.camera.updateProjectionMatrix();
            studio.renderer.setSize(w, h, false);
        };

        resize();
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(container);

        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const worldPos = new THREE.Vector3();
        const parallax = { x: 0, y: 0 };
        let hoveredSlotIdx: number | null = null;
        let pointerDownPos = { x: 0, y: 0 };

        const updatePointer = (event: PointerEvent) => {
            const rect = studio.renderer.domElement.getBoundingClientRect();
            pointer.x = ((event.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
            pointer.y = -((event.clientY - rect.top) / (rect.height || 1)) * 2 + 1;
            parallax.x = pointer.x;
            parallax.y = pointer.y;
        };

        const handlePointerMove = (event: PointerEvent) => {
            updatePointer(event);
            raycaster.setFromCamera(pointer, studio.camera);
            const hitIdx = findRackSlotIndex(raycaster.intersectObject(slotsGroup, true)[0]?.object ?? null);
            hoveredSlotIdx = hitIdx;
            studio.renderer.domElement.style.cursor = hitIdx !== null ? "pointer" : "grab";

            if (hitIdx !== null) {
                const hitItem = itemsRef.current[hitIdx];
                const slotObj = slotsGroup.getObjectByName(`rack_slot_${hitIdx}`);
                if (hitItem && slotObj && !hitItem.id.startsWith("__standby_") && hitItem.id !== selectedIdRef.current) {
                    slotObj.getWorldPosition(worldPos);
                    worldPos.y += 0.85;
                    worldPos.project(studio.camera);
                    const w = container.clientWidth || 1;
                    const h = container.clientHeight || 1;
                    const maxX = Math.max(w - 140, 140);
                    setHoveredHud({
                        item: hitItem,
                        x: Math.min(Math.max((worldPos.x * 0.5 + 0.5) * w, 140), maxX),
                        y: Math.max((-worldPos.y * 0.5 + 0.5) * h, 52),
                    });
                    return;
                }
            }
            setHoveredHud(null);
        };

        const handlePointerLeave = () => {
            hoveredSlotIdx = null;
            parallax.x = 0;
            parallax.y = 0;
            setHoveredHud(null);
        };

        const handlePointerDown = (event: PointerEvent) => { pointerDownPos = { x: event.clientX, y: event.clientY }; };

        const handlePointerUp = (event: PointerEvent) => {
            if (Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y) > 6) return;
            updatePointer(event);
            raycaster.setFromCamera(pointer, studio.camera);
            const hitIdx = findRackSlotIndex(raycaster.intersectObject(slotsGroup, true)[0]?.object ?? null);

            if (hitIdx !== null) {
                const hitItem = itemsRef.current[hitIdx];
                if (hitItem && !hitItem.id.startsWith("__standby_")) {
                    setHoveredHud(null);
                    onSelectRef.current?.(hitItem);
                    return;
                }
            }
            // Clicking empty stage returns any picked-up object to orbit
            if (selectedIdRef.current) onSelectRef.current?.(null);
        };

        const domEl = studio.renderer.domElement;
        domEl.addEventListener("pointermove", handlePointerMove);
        domEl.addEventListener("pointerleave", handlePointerLeave);
        domEl.addEventListener("pointerdown", handlePointerDown);
        domEl.addEventListener("pointerup", handlePointerUp);

        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let isVisible = true;
        const intersectionObserver = new IntersectionObserver(
            (entries) => { isVisible = entries[0]?.isIntersecting ?? true; },
            { threshold: 0.02 }
        );
        intersectionObserver.observe(container);

        let animationId = 0;
        const clock = new THREE.Clock();

        const animate = () => {
            animationId = requestAnimationFrame(animate);
            if (!isVisible) return;

            const elapsed = clock.getElapsedTime();
            const currentItems = itemsRef.current;
            const total = currentItems.length;
            const selectedId = selectedIdRef.current;
            const hasSelection = Boolean(selectedId);
            const currentMode = modeRef.current;
            const activeIdx = sliderIndexRef.current;
            const isDesktop = (container.clientWidth || 0) >= 1024;

            currentItems.forEach((item, idx) => {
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
                } else if (currentMode === "slider") {
                    // Wrapped shortest circular delta so the 3D slider loops seamlessly
                    let delta = idx - activeIdx;
                    if (total > 2) {
                        if (delta > total / 2) delta -= total;
                        if (delta < -total / 2) delta += total;
                    }
                    const absDelta = Math.abs(delta);
                    const waveY = prefersReducedMotion ? 0 : Math.sin(elapsed * (isLoadingRef.current ? 4.0 : 1.45) + phase) * 0.065;
                    tx = delta * 2.15;
                    ty = (absDelta === 0 ? 0.24 : -Math.min(absDelta, 3) * 0.06) + waveY + (isHovered ? 0.24 : 0);
                    tz = (absDelta === 0 ? 1.15 : -absDelta * 0.72) + (isHovered ? 0.38 : 0) - (hasSelection ? 2.15 : 0);
                    ry = -delta * 0.34 + (prefersReducedMotion ? 0 : Math.sin(elapsed * 0.8 + phase) * 0.05);
                    rx = isHovered ? -0.08 : 0;
                    sc = hasSelection ? 0.76 : absDelta === 0 ? (isHovered ? 1.14 : 1.08) : Math.max(0.72, 0.96 - absDelta * 0.09);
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

                const k = isPickedUp ? 0.12 : 0.1;
                slot.position.x += (tx - slot.position.x) * k;
                slot.position.y += (ty - slot.position.y) * k;
                slot.position.z += (tz - slot.position.z) * k;
                slot.rotation.x += (rx - slot.rotation.x) * k;
                slot.rotation.y += (ry - slot.rotation.y) * k;
                slot.rotation.z += (rz - slot.rotation.z) * k;
                slot.scale.setScalar(slot.scale.x + (sc - slot.scale.x) * k);
            });

            if (!prefersReducedMotion && !hasSelection) {
                studio.stageGroup.rotation.y += (parallax.x * 0.09 - studio.stageGroup.rotation.y) * 0.04;
            } else {
                studio.stageGroup.rotation.y += (0 - studio.stageGroup.rotation.y) * 0.08;
            }

            studio.controls.update();
            studio.renderer.render(studio.scene, studio.camera);
        };

        animationId = requestAnimationFrame(animate);

        return () => {
            rigRef.current = null;
            cancelAnimationFrame(animationId);
            intersectionObserver.disconnect();
            resizeObserver.disconnect();
            domEl.removeEventListener("pointermove", handlePointerMove);
            domEl.removeEventListener("pointerleave", handlePointerLeave);
            domEl.removeEventListener("pointerdown", handlePointerDown);
            domEl.removeEventListener("pointerup", handlePointerUp);
            disposeStudioScene(studio, container);
        };
        // WebGLRenderer lifecycle runs once on mount; state updates sync through refs and rigRef.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!webglSupported) return null;

    return (
        <div className={cn("relative h-full w-full", className)}>
            <div ref={containerRef} className="h-full w-full" />
            {hoveredHud && (
                <div
                    className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full border border-border bg-background/95 px-3 py-1.5 font-mono text-[11px] text-foreground backdrop-blur-sm"
                    style={{ left: `${hoveredHud.x}px`, top: `${hoveredHud.y}px`, borderLeftWidth: "3px", borderLeftColor: "#10b981" }}
                >
                    <div className="flex items-center gap-2 whitespace-nowrap">
                        <span className="font-semibold">
                            {hoveredHud.item.title.length > 28 ? `${hoveredHud.item.title.slice(0, 27)}…` : hoveredHud.item.title}
                        </span>
                        <span className="text-muted-foreground">· {getLanguageLabel(hoveredHud.item.language)} · klik ambil</span>
                    </div>
                </div>
            )}
        </div>
    );
}
