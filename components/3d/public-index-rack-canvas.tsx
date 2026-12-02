"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useTheme } from "next-themes";
import { PUBLIC_RACK_STANDBY_ITEMS } from "@/constants/reactbits";
import { createArchitecturalGridTexture } from "@/lib/three-cabinet";
import {
    buildRackCartridgeSlot,
    findRackSlotIndex,
    syncIndexRackTheme,
} from "@/lib/three-index-rack";
import { cn, getLanguageLabel } from "@/lib/utils";
import type {
    HoveredRackHUD,
    PublicIndexRackCanvasProps,
    PublicRackItem,
    PublicStageMode,
} from "@/types/reactbits";

type RackSceneRig = {
    scene: THREE.Scene;
    rackRoot: THREE.Group;
    slotsGroup: THREE.Group;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    accentLight: THREE.PointLight;
    shadowMaterial: THREE.ShadowMaterial;
    gridMaterial: THREE.MeshBasicMaterial;
};

function disposeObjectSubtree(group: THREE.Object3D) {
    group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
            obj.geometry.dispose();
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((mat) => {
                if ("map" in mat && mat.map instanceof THREE.Texture) {
                    mat.map.dispose();
                }
                mat.dispose();
            });
        }
    });
}

/**
 * Full-bleed frameless 3D Public Snippet Gallery supporting two lively modes:
 * - "slider": curved kinetic 3D carousel with active front focus
 * - "orbit": floating spatial constellation of varied geometric 3D artifacts
 * Clicking any 3D object physically picks it up into close-up inspection focus.
 */
export function PublicIndexRackCanvas({
    items,
    selectedItemId,
    mode,
    sliderIndex,
    onSelectItem,
    isLoading = false,
    className = "",
}: PublicIndexRackCanvasProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const rigRef = useRef<RackSceneRig | null>(null);

    const displayItems = items.length > 0 ? items : PUBLIC_RACK_STANDBY_ITEMS;
    const displayKey = displayItems
        .map((item) => `${item.id}:${item.title}:${item.language}:${item.slug ?? ""}`)
        .join("|");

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

    useEffect(() => {
        onSelectRef.current = onSelectItem;
    }, [onSelectItem]);

    useEffect(() => {
        selectedIdRef.current = selectedItemId;
        modeRef.current = mode;
        sliderIndexRef.current = sliderIndex;
        isLoadingRef.current = isLoading;

        const rig = rigRef.current;
        if (rig) {
            syncIndexRackTheme(rig.rackRoot, itemsRef.current, selectedItemId, isDark);
        }
    }, [selectedItemId, mode, sliderIndex, isLoading, isDark]);

    // Rebuild 3D artifact objects smoothly whenever live filtered public snippets change
    useEffect(() => {
        itemsRef.current = displayItems;
        const rig = rigRef.current;
        if (!rig) return;

        disposeObjectSubtree(rig.slotsGroup);
        rig.slotsGroup.clear();

        displayItems.forEach((item, index) => {
            const slot = buildRackCartridgeSlot(item, index, displayItems.length, isDark);
            slot.position.y = -0.9;
            slot.scale.setScalar(0.75);
            rig.slotsGroup.add(slot);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [displayKey]);

    // Sync lights, shadow catcher, floor grid, and PBR materials on theme switch
    useEffect(() => {
        const rig = rigRef.current;
        if (!rig) return;

        rig.scene.environmentIntensity = isDark ? 0.64 : 0.94;
        rig.keyLight.intensity = isDark ? 2.2 : 2.4;
        rig.rimLight.color.setHex(isDark ? 0xf59e0b : 0xd94e1f);
        rig.rimLight.intensity = isDark ? 1.9 : 0.9;
        rig.accentLight.color.setHex(isDark ? 0x10b981 : 0x059669);
        rig.accentLight.intensity = isDark ? 2.3 : 1.1;
        rig.shadowMaterial.opacity = isDark ? 0.44 : 0.16;

        const prevGrid = rig.gridMaterial.map;
        rig.gridMaterial.map = createArchitecturalGridTexture(isDark);
        rig.gridMaterial.opacity = isDark ? 0.56 : 0.68;
        rig.gridMaterial.needsUpdate = true;
        if (prevGrid) prevGrid.dispose();

        syncIndexRackTheme(rig.rackRoot, itemsRef.current, selectedIdRef.current, isDark);
    }, [isDark]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        let renderer: THREE.WebGLRenderer;
        try {
            renderer = new THREE.WebGLRenderer({
                alpha: true,
                antialias: true,
                powerPreference: "default",
            });
        } catch {
            queueMicrotask(() => setWebglSupported(false));
            return;
        }

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.domElement.style.display = "block";
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();

        const pmremGenerator = new THREE.PMREMGenerator(renderer);
        const roomEnv = new RoomEnvironment();
        const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
        scene.environment = envRT.texture;
        scene.environmentIntensity = isDark ? 0.64 : 0.94;
        roomEnv.dispose();

        const camera = new THREE.PerspectiveCamera(
            36,
            (container.clientWidth || 1) / (container.clientHeight || 1),
            0.1,
            60
        );
        camera.position.set(0, 1.35, 6.4);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.06;
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.minPolarAngle = Math.PI / 3.8;
        controls.maxPolarAngle = Math.PI / 1.92;
        controls.target.set(0, 0.05, 0);
        controls.update();

        const keyLight = new THREE.DirectionalLight(0xfffaf2, isDark ? 2.2 : 2.4);
        keyLight.position.set(4.5, 7.6, 5.8);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 22;
        keyLight.shadow.camera.left = -5.4;
        keyLight.shadow.camera.right = 5.4;
        keyLight.shadow.camera.top = 3.6;
        keyLight.shadow.camera.bottom = -3.6;
        keyLight.shadow.bias = -0.0004;
        keyLight.shadow.normalBias = 0.025;
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(
            isDark ? 0xf59e0b : 0xd94e1f,
            isDark ? 1.9 : 0.9
        );
        rimLight.position.set(-5.2, 3.0, -3.6);
        scene.add(rimLight);

        const accentLight = new THREE.PointLight(
            isDark ? 0x10b981 : 0x059669,
            isDark ? 2.3 : 1.1,
            12
        );
        accentLight.position.set(0, 0.8, 3.8);
        scene.add(accentLight);

        const stageGroup = new THREE.Group();
        scene.add(stageGroup);

        const shadowMaterial = new THREE.ShadowMaterial({
            opacity: isDark ? 0.44 : 0.16,
        });
        const shadowCatcher = new THREE.Mesh(
            new THREE.PlaneGeometry(22, 22),
            shadowMaterial
        );
        shadowCatcher.rotation.x = -Math.PI / 2;
        shadowCatcher.position.y = -1.245;
        shadowCatcher.receiveShadow = true;
        stageGroup.add(shadowCatcher);

        const gridTexture = createArchitecturalGridTexture(isDark);
        const gridMaterial = new THREE.MeshBasicMaterial({
            map: gridTexture,
            transparent: true,
            opacity: isDark ? 0.56 : 0.68,
            depthWrite: false,
        });
        const gridPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(15.5, 15.5),
            gridMaterial
        );
        gridPlane.rotation.x = -Math.PI / 2;
        gridPlane.position.y = -1.25;
        stageGroup.add(gridPlane);

        const rackRoot = new THREE.Group();
        const slotsGroup = new THREE.Group();
        rackRoot.add(slotsGroup);
        stageGroup.add(rackRoot);

        itemsRef.current.forEach((item, index) => {
            const slot = buildRackCartridgeSlot(
                item,
                index,
                itemsRef.current.length,
                isDark
            );
            slotsGroup.add(slot);
        });

        rigRef.current = {
            scene,
            rackRoot,
            slotsGroup,
            keyLight,
            rimLight,
            accentLight,
            shadowMaterial,
            gridMaterial,
        };

        const resize = () => {
            const width = container.clientWidth || 1;
            const height = container.clientHeight || 1;
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height, false);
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
            const rect = renderer.domElement.getBoundingClientRect();
            pointer.x = ((event.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
            pointer.y = -((event.clientY - rect.top) / (rect.height || 1)) * 2 + 1;
            parallax.x = pointer.x;
            parallax.y = pointer.y;
        };

        const handlePointerMove = (event: PointerEvent) => {
            updatePointer(event);
            raycaster.setFromCamera(pointer, camera);
            const hits = raycaster.intersectObject(slotsGroup, true);
            const hitIdx = hits.length > 0 ? findRackSlotIndex(hits[0].object) : null;
            hoveredSlotIdx = hitIdx;
            renderer.domElement.style.cursor = hitIdx !== null ? "pointer" : "grab";

            if (hitIdx !== null) {
                const hitItem = itemsRef.current[hitIdx];
                const slotObj = slotsGroup.getObjectByName(`rack_slot_${hitIdx}`);
                if (
                    hitItem &&
                    slotObj &&
                    !hitItem.id.startsWith("__standby_") &&
                    hitItem.id !== selectedIdRef.current
                ) {
                    slotObj.getWorldPosition(worldPos);
                    worldPos.y += 0.85;
                    worldPos.project(camera);
                    const width = container.clientWidth || 1;
                    const height = container.clientHeight || 1;
                    const screenX = (worldPos.x * 0.5 + 0.5) * width;
                    const screenY = (-worldPos.y * 0.5 + 0.5) * height;
                    const maxX = Math.max(width - 140, 140);
                    setHoveredHud({
                        item: hitItem,
                        x: Math.min(Math.max(screenX, 140), maxX),
                        y: Math.max(screenY, 52),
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

        const handlePointerDown = (event: PointerEvent) => {
            pointerDownPos = { x: event.clientX, y: event.clientY };
        };

        const handlePointerUp = (event: PointerEvent) => {
            const moveDist = Math.hypot(
                event.clientX - pointerDownPos.x,
                event.clientY - pointerDownPos.y
            );
            if (moveDist > 6) return;

            updatePointer(event);
            raycaster.setFromCamera(pointer, camera);
            const hits = raycaster.intersectObject(slotsGroup, true);
            const hitIdx = hits.length > 0 ? findRackSlotIndex(hits[0].object) : null;

            if (hitIdx !== null) {
                const hitItem = itemsRef.current[hitIdx];
                if (hitItem && !hitItem.id.startsWith("__standby_")) {
                    setHoveredHud(null);
                    onSelectRef.current?.(hitItem);
                    return;
                }
            }

            // Clicking open empty stage puts any picked-up object smoothly back into orbit
            if (selectedIdRef.current) {
                onSelectRef.current?.(null);
            }
        };

        renderer.domElement.addEventListener("pointermove", handlePointerMove);
        renderer.domElement.addEventListener("pointerleave", handlePointerLeave);
        renderer.domElement.addEventListener("pointerdown", handlePointerDown);
        renderer.domElement.addEventListener("pointerup", handlePointerUp);

        const prefersReducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        let isVisible = true;
        const intersectionObserver = new IntersectionObserver(
            (entries) => {
                isVisible = entries[0]?.isIntersecting ?? true;
            },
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
            const activeSliderIdx = sliderIndexRef.current;
            const isDesktop = (container.clientWidth || 0) >= 1024;

            currentItems.forEach((item, idx) => {
                const slot = slotsGroup.getObjectByName(`rack_slot_${idx}`);
                if (!slot) return;

                const isPickedUp = selectedId === item.id;
                const isHovered = hoveredSlotIdx === idx && !isPickedUp;
                const phase = (slot.userData.phase as number) ?? idx;
                const tiltZ = (slot.userData.tiltZ as number) ?? 0;

                let targetX = 0;
                let targetY = 0.05;
                let targetZ = 0;
                let targetRotX = 0;
                let targetRotY = 0;
                let targetRotZ = 0;
                let targetScale = 1;

                if (isPickedUp) {
                    // Physically lift & glide picked-up object right into close-up camera focus
                    targetX = isDesktop ? -1.45 : 0;
                    targetY = isDesktop ? 0.16 : 0.35;
                    targetZ = isDesktop ? 2.55 : 2.1;
                    targetRotX = prefersReducedMotion ? -0.04 : -0.04 + parallax.y * 0.16;
                    targetRotY = prefersReducedMotion ? 0.14 : 0.14 + parallax.x * 0.28;
                    targetRotZ = 0;
                    targetScale = isDesktop ? 1.24 : 1.06;
                } else if (currentMode === "slider") {
                    // Wrapped shortest circular delta so the 3D slider wraps effortlessly
                    let delta = idx - activeSliderIdx;
                    if (total > 2) {
                        if (delta > total / 2) delta -= total;
                        if (delta < -total / 2) delta += total;
                    }

                    const absDelta = Math.abs(delta);
                    const waveSpeed = isLoadingRef.current ? 4.0 : 1.45;
                    const waveY = prefersReducedMotion
                        ? 0
                        : Math.sin(elapsed * waveSpeed + phase) * 0.065;

                    targetX = delta * 2.15;
                    targetY =
                        (absDelta === 0 ? 0.24 : -Math.min(absDelta, 3) * 0.06) +
                        waveY +
                        (isHovered ? 0.24 : 0);
                    targetZ =
                        (absDelta === 0 ? 1.15 : -absDelta * 0.72) +
                        (isHovered ? 0.38 : 0) -
                        (hasSelection ? 2.15 : 0);
                    targetRotY =
                        -delta * 0.34 +
                        (prefersReducedMotion ? 0 : Math.sin(elapsed * 0.8 + phase) * 0.05);
                    targetRotX = isHovered ? -0.08 : 0;
                    targetRotZ = 0;
                    targetScale =
                        hasSelection
                            ? 0.76
                            : absDelta === 0
                              ? isHovered
                                  ? 1.14
                                  : 1.08
                              : Math.max(0.72, 0.96 - absDelta * 0.09);
                } else {
                    // Lively 3D spatial orbit constellation of varied geometric objects
                    const baseOrbitX = (slot.userData.orbitX as number) ?? 0;
                    const baseOrbitY = (slot.userData.orbitY as number) ?? 0.1;
                    const baseOrbitZ = (slot.userData.orbitZ as number) ?? 0;

                    const driftAngle = prefersReducedMotion ? 0 : elapsed * 0.22;
                    const cosA = Math.cos(driftAngle);
                    const sinA = Math.sin(driftAngle);
                    const rotOrbitX = baseOrbitX * cosA - baseOrbitZ * sinA;
                    const rotOrbitZ = baseOrbitX * sinA + baseOrbitZ * cosA;
                    const bobY = prefersReducedMotion
                        ? 0
                        : Math.sin(elapsed * 1.35 + phase) * 0.16;

                    targetX = rotOrbitX * (hasSelection ? 1.25 : 1);
                    targetY = baseOrbitY + bobY + (isHovered ? 0.26 : 0);
                    targetZ = rotOrbitZ + (isHovered ? 0.55 : 0) - (hasSelection ? 2.2 : 0);
                    targetRotY = prefersReducedMotion
                        ? 0
                        : Math.sin(elapsed * 0.7 + phase) * 0.36;
                    targetRotX = isHovered
                        ? -0.08
                        : prefersReducedMotion
                          ? 0
                          : Math.cos(elapsed * 0.85 + phase) * 0.07;
                    targetRotZ = isHovered ? 0 : tiltZ;
                    targetScale = hasSelection ? 0.72 : isHovered ? 1.14 : 0.96;
                }

                const lerpFactor = isPickedUp ? 0.12 : 0.1;
                slot.position.x += (targetX - slot.position.x) * lerpFactor;
                slot.position.y += (targetY - slot.position.y) * lerpFactor;
                slot.position.z += (targetZ - slot.position.z) * lerpFactor;
                slot.rotation.x += (targetRotX - slot.rotation.x) * lerpFactor;
                slot.rotation.y += (targetRotY - slot.rotation.y) * lerpFactor;
                slot.rotation.z += (targetRotZ - slot.rotation.z) * lerpFactor;
                const nextScale = slot.scale.x + (targetScale - slot.scale.x) * lerpFactor;
                slot.scale.setScalar(nextScale);
            });

            if (!prefersReducedMotion && !hasSelection) {
                const targetYaw = parallax.x * 0.09;
                stageGroup.rotation.y += (targetYaw - stageGroup.rotation.y) * 0.04;
            } else {
                stageGroup.rotation.y += (0 - stageGroup.rotation.y) * 0.08;
            }

            controls.update();
            renderer.render(scene, camera);
        };

        animationId = requestAnimationFrame(animate);

        return () => {
            rigRef.current = null;
            cancelAnimationFrame(animationId);
            intersectionObserver.disconnect();
            resizeObserver.disconnect();
            renderer.domElement.removeEventListener("pointermove", handlePointerMove);
            renderer.domElement.removeEventListener("pointerleave", handlePointerLeave);
            renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
            renderer.domElement.removeEventListener("pointerup", handlePointerUp);
            controls.dispose();

            disposeObjectSubtree(scene);
            envRT.dispose();
            pmremGenerator.dispose();
            renderer.dispose();
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement);
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    if (!webglSupported) {
        return null;
    }

    return (
        <div className={cn("relative h-full w-full", className)}>
            <div ref={containerRef} className="h-full w-full" />

            {hoveredHud && (
                <div
                    className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full border border-border bg-background/95 px-3 py-1.5 font-mono text-[11px] text-foreground backdrop-blur-sm"
                    style={{
                        left: `${hoveredHud.x}px`,
                        top: `${hoveredHud.y}px`,
                        borderLeftWidth: "3px",
                        borderLeftColor: "#10b981",
                    }}
                >
                    <div className="flex items-center gap-2 whitespace-nowrap">
                        <span className="font-semibold">
                            {hoveredHud.item.title.length > 28
                                ? `${hoveredHud.item.title.slice(0, 27)}…`
                                : hoveredHud.item.title}
                        </span>
                        <span className="text-muted-foreground">
                            · {getLanguageLabel(hoveredHud.item.language)} · klik ambil
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
