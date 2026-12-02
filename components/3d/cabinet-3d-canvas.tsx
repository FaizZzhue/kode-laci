"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { useTheme } from "next-themes";
import {
    CABINET_GLB_PATH, DRAWER_CARDS_LIFT_Y, DRAWER_CARDS_RAISED_Y,
    DRAWER_CARDS_RAISED_Z, DRAWER_OPEN_Z, DRAWER_PEEK_Z,
} from "@/constants/reactbits";
import {
    buildProceduralCabinetFallback, findDrawerCardsNodeName,
    findDrawerNodeName, syncCabinetMaterialsWithTheme,
} from "@/lib/three-cabinet";
import { createStudioScene, disposeStudioScene, syncStudioTheme, type StudioSceneHandle } from "@/lib/three-studio";
import { cn } from "@/lib/utils";
import type {
    Cabinet3DCanvasProps, CabinetDrawerConfig, CabinetDrawerNodeName, HoveredDrawerHUD,
} from "@/types/reactbits";

type CabinetRig = { studio: StudioSceneHandle; cabinetRoot: THREE.Object3D | null };

export function Cabinet3DCanvas(props: Cabinet3DCanvasProps) {
    const { drawers, activeDrawerId, onSelectDrawer, isPaperRaised = false, onPaperClick, layout = "hero", className = "" } = props;

    const containerRef = useRef<HTMLDivElement | null>(null);
    const drawersRef = useRef<readonly CabinetDrawerConfig[]>(drawers);
    const activeDrawerIdRef = useRef<string | null>(activeDrawerId);
    const isPaperRaisedRef = useRef<boolean>(isPaperRaised);
    const onSelectRef = useRef<(id: string) => void>(onSelectDrawer);
    const onPaperClickRef = useRef<((drawerId: string) => void) | undefined>(onPaperClick);
    const rigRef = useRef<CabinetRig | null>(null);

    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";

    const [webglSupported, setWebglSupported] = useState(true);
    const [modelReady, setModelReady] = useState(false);
    const [hoveredHud, setHoveredHud] = useState<HoveredDrawerHUD | null>(null);

    useEffect(() => {
        drawersRef.current = drawers;
        activeDrawerIdRef.current = activeDrawerId;
        isPaperRaisedRef.current = isPaperRaised;
        if (rigRef.current?.cabinetRoot) {
            syncCabinetMaterialsWithTheme(rigRef.current.cabinetRoot, drawers, activeDrawerId, isDark);
        }
    }, [drawers, activeDrawerId, isPaperRaised, isDark]);

    useEffect(() => {
        onSelectRef.current = onSelectDrawer;
        onPaperClickRef.current = onPaperClick;
    }, [onSelectDrawer, onPaperClick]);

    useEffect(() => {
        const rig = rigRef.current;
        if (!rig) return;
        syncStudioTheme(rig.studio, isDark);
        if (rig.cabinetRoot) {
            syncCabinetMaterialsWithTheme(rig.cabinetRoot, drawersRef.current, activeDrawerIdRef.current, isDark);
        }
    }, [isDark]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const studio = createStudioScene({
            container, isDark,
            fov: layout === "vault" ? 32 : 34,
            cameraPos: layout === "vault" ? [2.85, 1.55, 5.15] : [3.25, 1.75, 5.45],
            controlsTarget: [0, -0.02, 0.18],
            maxPolarAngle: Math.PI / 2.05,
            floorY: -1.3,
            gridSize: 11.5,
            shadowExtent: 3.4,
            maxPixelRatio: 2,
            powerPreference: "high-performance",
        });

        if (!studio) {
            queueMicrotask(() => setWebglSupported(false));
            return;
        }

        const rig: CabinetRig = { studio, cabinetRoot: null };
        rigRef.current = rig;

        const drawerNodes: Partial<Record<CabinetDrawerNodeName, THREE.Object3D>> = {};
        const cardStacks: Partial<Record<CabinetDrawerNodeName, THREE.Object3D>> = {};
        let disposed = false;

        const registerCabinetScene = (rootObj: THREE.Object3D) => {
            rootObj.rotation.y = -0.32;
            studio.stageGroup.add(rootObj);
            rig.cabinetRoot = rootObj;
            syncCabinetMaterialsWithTheme(rootObj, drawersRef.current, activeDrawerIdRef.current, isDark);

            (["drawer_ts", "drawer_sql", "drawer_py"] as const).forEach((nodeName) => {
                const node = rootObj.getObjectByName(nodeName);
                if (!node) return;
                drawerNodes[nodeName] = node;
                const stack = node.getObjectByName(`${nodeName}_cards`);
                if (stack) cardStacks[nodeName] = stack;
            });
            setModelReady(true);
        };

        new GLTFLoader().load(
            CABINET_GLB_PATH,
            (gltf) => { if (!disposed) registerCabinetScene(gltf.scene); },
            undefined,
            () => { if (!disposed) registerCabinetScene(buildProceduralCabinetFallback(drawersRef.current, isDark)); }
        );

        // Shift optical center right on wide screens so left HUD stays unobstructed
        const resize = () => {
            const w = container.clientWidth || 1;
            const h = container.clientHeight || 1;
            studio.camera.aspect = w / h;
            if (w >= 1024) {
                const shiftX = layout === "vault" ? -w * 0.23 : -w * 0.21;
                const shiftY = layout === "vault" ? h * 0.02 : -h * 0.01;
                studio.camera.setViewOffset(w, h, shiftX, shiftY, w, h);
            } else {
                studio.camera.clearViewOffset();
            }
            studio.camera.updateProjectionMatrix();
            studio.renderer.setSize(w, h, false);
        };

        resize();
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(container);

        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const worldPos = new THREE.Vector3();
        let hoveredNodeName: CabinetDrawerNodeName | null = null;
        let hoveredCardsNodeName: CabinetDrawerNodeName | null = null;
        let pointerDownPos = { x: 0, y: 0 };
        const parallaxTarget = { x: 0, y: 0 };

        const updatePointer = (event: PointerEvent) => {
            const rect = studio.renderer.domElement.getBoundingClientRect();
            pointer.x = ((event.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
            pointer.y = -((event.clientY - rect.top) / (rect.height || 1)) * 2 + 1;
            parallaxTarget.x = pointer.x;
            parallaxTarget.y = pointer.y;
        };

        const projectNode = (node: THREE.Object3D, zOff = 0.95, yOff = 0) => {
            node.getWorldPosition(worldPos);
            worldPos.z += zOff;
            worldPos.y += yOff;
            worldPos.project(studio.camera);
            return {
                x: (worldPos.x * 0.5 + 0.5) * (container.clientWidth || 1),
                y: (-worldPos.y * 0.5 + 0.5) * (container.clientHeight || 1),
            };
        };

        const handlePointerMove = (event: PointerEvent) => {
            if (!rig.cabinetRoot) return;
            updatePointer(event);
            raycaster.setFromCamera(pointer, studio.camera);
            const hitObj = raycaster.intersectObject(rig.cabinetRoot, true)[0]?.object ?? null;
            const hitCardsNode = findDrawerCardsNodeName(hitObj);
            const hitNode = findDrawerNodeName(hitObj);

            hoveredNodeName = hitNode;
            hoveredCardsNodeName = null;

            if (hitCardsNode && onPaperClickRef.current) {
                const cfg = drawersRef.current.find((item) => item.nodeName === hitCardsNode);
                const stackObj = cardStacks[hitCardsNode];
                if (cfg && stackObj && activeDrawerIdRef.current === cfg.id) {
                    hoveredCardsNodeName = hitCardsNode;
                    studio.renderer.domElement.style.cursor = "pointer";
                    const pos = projectNode(stackObj, 0.4, 0.25);
                    const maxX = Math.max((container.clientWidth || 320) - 130, 130);
                    setHoveredHud({ drawer: cfg, x: Math.min(Math.max(pos.x, 130), maxX), y: Math.max(pos.y - 14, 48), isPaper: true });
                    return;
                }
            }

            studio.renderer.domElement.style.cursor = hitNode ? "pointer" : "grab";
            if (hitNode) {
                const cfg = drawersRef.current.find((item) => item.nodeName === hitNode);
                const nodeObj = drawerNodes[hitNode];
                if (cfg && nodeObj) {
                    const pos = projectNode(nodeObj);
                    const maxX = Math.max((container.clientWidth || 320) - 110, 120);
                    setHoveredHud({ drawer: cfg, x: Math.min(Math.max(pos.x, 110), maxX), y: Math.max(pos.y - 16, 48) });
                    return;
                }
            }
            setHoveredHud(null);
        };

        const handlePointerLeave = () => {
            hoveredNodeName = null;
            hoveredCardsNodeName = null;
            parallaxTarget.x = 0;
            parallaxTarget.y = 0;
            setHoveredHud(null);
        };

        const handlePointerDown = (event: PointerEvent) => { pointerDownPos = { x: event.clientX, y: event.clientY }; };

        const handlePointerUp = (event: PointerEvent) => {
            if (!rig.cabinetRoot) return;
            if (Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y) > 6) return;

            updatePointer(event);
            raycaster.setFromCamera(pointer, studio.camera);
            const hitObj = raycaster.intersectObject(rig.cabinetRoot, true)[0]?.object ?? null;

            // Clicking code sheets inside an open drawer lifts them instead of closing the drawer
            const hitCardsNode = findDrawerCardsNodeName(hitObj);
            if (hitCardsNode && onPaperClickRef.current) {
                const cfg = drawersRef.current.find((item) => item.nodeName === hitCardsNode);
                if (cfg && activeDrawerIdRef.current === cfg.id) {
                    onPaperClickRef.current(cfg.id);
                    return;
                }
            }

            const hitNode = findDrawerNodeName(hitObj);
            if (hitNode) {
                const cfg = drawersRef.current.find((item) => item.nodeName === hitNode);
                if (cfg) onSelectRef.current(cfg.id);
            }
        };

        const domEl = studio.renderer.domElement;
        domEl.addEventListener("pointermove", handlePointerMove);
        domEl.addEventListener("pointerleave", handlePointerLeave);
        domEl.addEventListener("pointerdown", handlePointerDown);
        domEl.addEventListener("pointerup", handlePointerUp);

        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let animationId = 0;

        const animate = () => {
            drawersRef.current.forEach((cfg) => {
                const drawerObj = drawerNodes[cfg.nodeName];
                if (!drawerObj) return;

                const isActive = activeDrawerIdRef.current === cfg.id;
                const isHovered = hoveredNodeName === cfg.nodeName;
                const targetZ = isActive ? DRAWER_OPEN_Z : isHovered ? DRAWER_PEEK_Z : 0;
                drawerObj.position.z += (targetZ - drawerObj.position.z) * 0.14;

                // Lift code sheets out of the open drawer when hovered or clicked
                const stackObj = cardStacks[cfg.nodeName];
                if (stackObj) {
                    const isPaperHovered = isActive && hoveredCardsNodeName === cfg.nodeName;
                    const isRaised = isActive && isPaperRaisedRef.current;
                    const targetY = isRaised
                        ? -0.02 + DRAWER_CARDS_RAISED_Y
                        : isPaperHovered ? -0.02 + DRAWER_CARDS_LIFT_Y + 0.1
                        : isActive ? -0.02 + DRAWER_CARDS_LIFT_Y
                        : isHovered ? 0.03 : -0.02;
                    const targetStackZ = isRaised ? 0.02 + DRAWER_CARDS_RAISED_Z : isPaperHovered ? 0.07 : 0.02;
                    const targetRotX = isRaised ? -0.22 : isPaperHovered ? -0.17 : isActive ? -0.14 : isHovered ? -0.04 : 0;

                    stackObj.position.y += (targetY - stackObj.position.y) * 0.13;
                    stackObj.position.z += (targetStackZ - stackObj.position.z) * 0.13;
                    stackObj.rotation.x += (targetRotX - stackObj.rotation.x) * 0.13;
                }
            });

            if (!prefersReducedMotion) {
                studio.stageGroup.rotation.y += (parallaxTarget.x * 0.075 - studio.stageGroup.rotation.y) * 0.05;
            }

            studio.controls.update();
            studio.renderer.render(studio.scene, studio.camera);
            animationId = requestAnimationFrame(animate);
        };

        animationId = requestAnimationFrame(animate);

        return () => {
            disposed = true;
            rigRef.current = null;
            cancelAnimationFrame(animationId);
            resizeObserver.disconnect();
            domEl.removeEventListener("pointermove", handlePointerMove);
            domEl.removeEventListener("pointerleave", handlePointerLeave);
            domEl.removeEventListener("pointerdown", handlePointerDown);
            domEl.removeEventListener("pointerup", handlePointerUp);
            disposeStudioScene(studio, container);
        };
        // Renderer initializes once per layout; theme and data updates sync in-place via rigRef.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [layout]);

    if (!webglSupported) {
        return (
            <div className={cn("flex h-full w-full items-center justify-end p-6", className)}>
                <div className="w-full max-w-xs space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">Indeks Laci (2D)</p>
                    {drawers.map((drawer) => (
                        <button
                            key={drawer.id}
                            type="button"
                            onClick={() => onSelectDrawer(drawer.id)}
                            className={cn(
                                "flex w-full items-center justify-between border-l-2 bg-surface/80 px-3.5 py-2.5 text-left font-mono text-xs transition-colors",
                                activeDrawerId === drawer.id ? "border-primary text-foreground" : "border-border text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <span>{drawer.indexCode} · {drawer.label}</span>
                            {typeof drawer.count === "number" && <span>{drawer.count}</span>}
                        </button>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className={cn("relative h-full w-full", className)}>
            <div ref={containerRef} className="h-full w-full" />
            {!modelReady && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-[18%]">
                    <span className="font-mono text-xs text-muted-foreground">memuat tampilan 3d...</span>
                </div>
            )}
            {hoveredHud && (
                <div
                    className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full border border-border bg-background/95 px-3 py-1.5 font-mono text-[11px] text-foreground backdrop-blur-sm"
                    style={{ left: `${hoveredHud.x}px`, top: `${hoveredHud.y}px`, borderLeftWidth: "3px", borderLeftColor: hoveredHud.drawer.ledColor }}
                >
                    <div className="flex items-center gap-2 whitespace-nowrap">
                        {hoveredHud.isPaper ? (
                            <>
                                <span className="font-semibold">Kertas Kode</span>
                                <span className="text-muted-foreground">· {isPaperRaised ? "klik turunkan" : "klik lihat kode"}</span>
                            </>
                        ) : (
                            <>
                                <span className="text-muted-foreground">{hoveredHud.drawer.indexCode}</span>
                                <span className="font-semibold">{hoveredHud.drawer.label}</span>
                                {typeof hoveredHud.drawer.count === "number" && (
                                    <span className="text-muted-foreground">({hoveredHud.drawer.count})</span>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
