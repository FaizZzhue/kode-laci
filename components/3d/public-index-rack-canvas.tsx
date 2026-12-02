"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useTheme } from "next-themes";
import { PUBLIC_RACK_STANDBY_ITEMS } from "@/constants/reactbits";
import { createArchitecturalGridTexture } from "@/lib/three-cabinet";
import {
    buildIndexRackBase,
    buildRackCartridgeSlot,
    findRackSlotIndex,
    syncIndexRackTheme,
} from "@/lib/three-index-rack";
import { cn, getLanguageLabel } from "@/lib/utils";
import type {
    HoveredRackHUD,
    PublicIndexRackCanvasProps,
    PublicRackItem,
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
 * Frameless 3D Public Snippet Cartridge Rack that syncs bidirectionally with the catalogue grid:
 * hovering a card or 3D cartridge lifts & fans that cartridge out while parting its neighbors.
 */
export function PublicIndexRackCanvas({
    items,
    activeItemId,
    onHoverItem,
    onSelectItem,
    isLoading = false,
    className = "",
}: PublicIndexRackCanvasProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const rigRef = useRef<RackSceneRig | null>(null);

    const displayItems = items.length > 0 ? items.slice(0, 6) : PUBLIC_RACK_STANDBY_ITEMS;
    const displayKey = displayItems
        .map((item) => `${item.id}:${item.title}:${item.language}:${item.slug ?? ""}`)
        .join("|");

    const itemsRef = useRef<readonly PublicRackItem[]>(displayItems);
    const activeItemIdRef = useRef<string | null>(activeItemId);
    const isLoadingRef = useRef<boolean>(isLoading);
    const onHoverRef = useRef(onHoverItem);
    const onSelectRef = useRef(onSelectItem);

    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";

    const [webglSupported, setWebglSupported] = useState(true);
    const [hoveredHud, setHoveredHud] = useState<HoveredRackHUD | null>(null);

    useEffect(() => {
        onHoverRef.current = onHoverItem;
        onSelectRef.current = onSelectItem;
    }, [onHoverItem, onSelectItem]);

    useEffect(() => {
        activeItemIdRef.current = activeItemId;
        isLoadingRef.current = isLoading;
        const rig = rigRef.current;
        if (rig) {
            syncIndexRackTheme(rig.rackRoot, itemsRef.current, activeItemId, isDark);
        }
    }, [activeItemId, isLoading, isDark]);

    // Rebuild 3D cartridge slots smoothly whenever the live filtered public snippets change
    useEffect(() => {
        itemsRef.current = displayItems;
        const rig = rigRef.current;
        if (!rig) return;

        disposeObjectSubtree(rig.slotsGroup);
        rig.slotsGroup.clear();

        const rackBase = buildIndexRackBase(displayItems.length, isDark);
        rig.slotsGroup.add(rackBase);

        displayItems.forEach((item, index) => {
            const slot = buildRackCartridgeSlot(item, index, displayItems.length, isDark);
            // Start slightly recessed so new filter results rise crisply into place
            slot.position.y = -0.34;
            rig.slotsGroup.add(slot);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [displayKey]);

    // Sync studio lights, transparent shadow catcher, floor grid, and cartridge materials on theme toggle
    useEffect(() => {
        const rig = rigRef.current;
        if (!rig) return;

        rig.scene.environmentIntensity = isDark ? 0.62 : 0.92;
        rig.keyLight.intensity = isDark ? 2.15 : 2.35;
        rig.rimLight.color.setHex(isDark ? 0xf59e0b : 0xd94e1f);
        rig.rimLight.intensity = isDark ? 1.85 : 0.88;
        rig.accentLight.color.setHex(isDark ? 0x10b981 : 0x059669);
        rig.accentLight.intensity = isDark ? 2.2 : 1.05;
        rig.shadowMaterial.opacity = isDark ? 0.44 : 0.16;

        const prevGrid = rig.gridMaterial.map;
        rig.gridMaterial.map = createArchitecturalGridTexture(isDark);
        rig.gridMaterial.opacity = isDark ? 0.56 : 0.68;
        rig.gridMaterial.needsUpdate = true;
        if (prevGrid) prevGrid.dispose();

        syncIndexRackTheme(rig.rackRoot, itemsRef.current, activeItemIdRef.current, isDark);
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
        scene.environmentIntensity = isDark ? 0.62 : 0.92;
        roomEnv.dispose();

        const camera = new THREE.PerspectiveCamera(
            33,
            (container.clientWidth || 1) / (container.clientHeight || 1),
            0.1,
            60
        );
        camera.position.set(1.75, 1.65, 5.25);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.06;
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.minPolarAngle = Math.PI / 4.4;
        controls.maxPolarAngle = Math.PI / 2.02;
        controls.target.set(0, -0.08, 0);
        controls.update();

        const keyLight = new THREE.DirectionalLight(0xfffaf2, isDark ? 2.15 : 2.35);
        keyLight.position.set(4.6, 7.0, 5.4);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 20;
        keyLight.shadow.camera.left = -4.2;
        keyLight.shadow.camera.right = 4.2;
        keyLight.shadow.camera.top = 3.2;
        keyLight.shadow.camera.bottom = -3.2;
        keyLight.shadow.bias = -0.0004;
        keyLight.shadow.normalBias = 0.025;
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(
            isDark ? 0xf59e0b : 0xd94e1f,
            isDark ? 1.85 : 0.88
        );
        rimLight.position.set(-4.8, 2.8, -3.4);
        scene.add(rimLight);

        const accentLight = new THREE.PointLight(
            isDark ? 0x10b981 : 0x059669,
            isDark ? 2.2 : 1.05,
            10
        );
        accentLight.position.set(2.4, 0.2, 3.2);
        scene.add(accentLight);

        const stageGroup = new THREE.Group();
        scene.add(stageGroup);

        const shadowMaterial = new THREE.ShadowMaterial({
            opacity: isDark ? 0.44 : 0.16,
        });
        const shadowCatcher = new THREE.Mesh(
            new THREE.PlaneGeometry(18, 18),
            shadowMaterial
        );
        shadowCatcher.rotation.x = -Math.PI / 2;
        shadowCatcher.position.y = -0.865;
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
            new THREE.PlaneGeometry(12.5, 12.5),
            gridMaterial
        );
        gridPlane.rotation.x = -Math.PI / 2;
        gridPlane.position.y = -0.87;
        stageGroup.add(gridPlane);

        const rackRoot = new THREE.Group();
        const slotsGroup = new THREE.Group();
        rackRoot.add(slotsGroup);
        stageGroup.add(rackRoot);

        // Initial rack population
        const initialBase = buildIndexRackBase(itemsRef.current.length, isDark);
        slotsGroup.add(initialBase);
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

            if (width >= 1024) {
                camera.setViewOffset(width, height, -width * 0.2, 0, width, height);
            } else {
                camera.clearViewOffset();
            }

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

            if (hitIdx !== hoveredSlotIdx) {
                hoveredSlotIdx = hitIdx;
                const hitItem = hitIdx !== null ? itemsRef.current[hitIdx] : null;
                if (hitItem && !hitItem.id.startsWith("__standby_")) {
                    onHoverRef.current?.(hitItem.id);
                } else {
                    onHoverRef.current?.(null);
                }
            }

            renderer.domElement.style.cursor = hitIdx !== null ? "pointer" : "grab";

            if (hitIdx !== null) {
                const hitItem = itemsRef.current[hitIdx];
                const slotObj = slotsGroup.getObjectByName(`rack_slot_${hitIdx}`);
                if (hitItem && slotObj && !hitItem.id.startsWith("__standby_")) {
                    slotObj.getWorldPosition(worldPos);
                    worldPos.y += 0.62;
                    worldPos.project(camera);
                    const width = container.clientWidth || 1;
                    const height = container.clientHeight || 1;
                    const screenX = (worldPos.x * 0.5 + 0.5) * width;
                    const screenY = (-worldPos.y * 0.5 + 0.5) * height;
                    const maxX = Math.max(width - 130, 140);
                    setHoveredHud({
                        item: hitItem,
                        x: Math.min(Math.max(screenX, 130), maxX),
                        y: Math.max(screenY, 44),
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
            onHoverRef.current?.(null);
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
                    onSelectRef.current?.(hitItem);
                }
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

            // Resolve focused slot index from either direct 3D hover or grid card hover
            let focusIndex: number | null = hoveredSlotIdx;
            if (focusIndex === null && activeItemIdRef.current) {
                const matchedIdx = currentItems.findIndex(
                    (it) => it.id === activeItemIdRef.current
                );
                if (matchedIdx >= 0) {
                    focusIndex = matchedIdx;
                }
            }

            currentItems.forEach((_item, idx) => {
                const slot = slotsGroup.getObjectByName(`rack_slot_${idx}`);
                if (!slot) return;

                const baseX = (slot.userData.baseX as number) ?? 0;
                const baseY = (slot.userData.baseY as number) ?? 0.04;
                const baseZ = (slot.userData.baseZ as number) ?? 0;

                const isFocused = focusIndex === idx;
                const waveSpeed = isLoadingRef.current ? 4.2 : 1.55;
                const waveAmp = prefersReducedMotion
                    ? 0
                    : isLoadingRef.current
                      ? 0.085
                      : 0.032;
                const ambientWave = Math.sin(elapsed * waveSpeed + idx * 0.68) * waveAmp;

                // Part neighboring cartridges gently aside when one cartridge is focused
                let neighborShiftX = 0;
                if (focusIndex !== null && !isFocused) {
                    neighborShiftX = idx < focusIndex ? -0.17 : 0.17;
                }

                const targetX = baseX + neighborShiftX;
                const targetY = isFocused ? baseY + 0.34 : baseY + ambientWave;
                const targetZ = isFocused ? baseZ + 0.44 : baseZ;
                const targetRotY = isFocused ? -0.05 : -0.34;
                const targetRotX = isFocused ? -0.06 : 0;

                slot.position.x += (targetX - slot.position.x) * 0.14;
                slot.position.y += (targetY - slot.position.y) * 0.14;
                slot.position.z += (targetZ - slot.position.z) * 0.14;
                slot.rotation.y += (targetRotY - slot.rotation.y) * 0.14;
                slot.rotation.x += (targetRotX - slot.rotation.x) * 0.14;
            });

            if (!prefersReducedMotion) {
                const targetYaw = parallax.x * 0.075;
                stageGroup.rotation.y += (targetYaw - stageGroup.rotation.y) * 0.05;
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
                            · {getLanguageLabel(hoveredHud.item.language)}
                        </span>
                    </div>
                </div>
            )}
        </div>
    );
}
