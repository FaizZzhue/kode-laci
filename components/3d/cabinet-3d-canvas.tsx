"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { useTheme } from "next-themes";
import {
    CABINET_GLB_PATH,
    DRAWER_CARDS_LIFT_Y,
    DRAWER_OPEN_Z,
    DRAWER_PEEK_Z,
} from "@/constants/reactbits";
import {
    buildProceduralCabinetFallback,
    createArchitecturalGridTexture,
    findDrawerNodeName,
    syncCabinetMaterialsWithTheme,
} from "@/lib/three-cabinet";
import { cn } from "@/lib/utils";
import type {
    Cabinet3DCanvasProps,
    CabinetDrawerConfig,
    CabinetDrawerNodeName,
    HoveredDrawerHUD,
} from "@/types/reactbits";

type SceneRig = {
    scene: THREE.Scene;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    accentLight: THREE.PointLight;
    shadowMaterial: THREE.ShadowMaterial;
    gridMaterial: THREE.MeshBasicMaterial;
    cabinetRoot: THREE.Object3D | null;
};

/**
 * Frameless, edge-to-edge interactive 3D cabinet stage with PBR studio reflections,
 * real-time cast shadows on a transparent floor, dynamic nameplate labels, and rising code cards.
 */
export function Cabinet3DCanvas({
    drawers,
    activeDrawerId,
    onSelectDrawer,
    layout = "hero",
    className = "",
}: Cabinet3DCanvasProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const drawersRef = useRef<readonly CabinetDrawerConfig[]>(drawers);
    const activeDrawerIdRef = useRef<string | null>(activeDrawerId);
    const onSelectRef = useRef<(id: string) => void>(onSelectDrawer);
    const rigRef = useRef<SceneRig | null>(null);

    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";

    const [webglSupported, setWebglSupported] = useState(true);
    const [modelReady, setModelReady] = useState(false);
    const [hoveredHud, setHoveredHud] = useState<HoveredDrawerHUD | null>(null);

    useEffect(() => {
        drawersRef.current = drawers;
        activeDrawerIdRef.current = activeDrawerId;
        if (rigRef.current?.cabinetRoot) {
            syncCabinetMaterialsWithTheme(
                rigRef.current.cabinetRoot,
                drawers,
                activeDrawerId,
                isDark
            );
        }
    }, [drawers, activeDrawerId, isDark]);

    useEffect(() => {
        onSelectRef.current = onSelectDrawer;
    }, [onSelectDrawer]);

    // Sync lights, shadow intensity, floor grid, and cabinet materials cleanly on theme switch
    useEffect(() => {
        const rig = rigRef.current;
        if (!rig) return;

        rig.scene.environmentIntensity = isDark ? 0.62 : 0.92;
        rig.keyLight.intensity = isDark ? 2.15 : 2.35;
        rig.rimLight.color.setHex(isDark ? 0xf59e0b : 0xd94e1f);
        rig.rimLight.intensity = isDark ? 1.85 : 0.9;
        rig.accentLight.color.setHex(isDark ? 0x10b981 : 0x059669);
        rig.accentLight.intensity = isDark ? 2.2 : 1.05;
        rig.shadowMaterial.opacity = isDark ? 0.46 : 0.17;

        const prevGridMap = rig.gridMaterial.map;
        rig.gridMaterial.map = createArchitecturalGridTexture(isDark);
        rig.gridMaterial.opacity = isDark ? 0.6 : 0.72;
        rig.gridMaterial.needsUpdate = true;
        if (prevGridMap) {
            prevGridMap.dispose();
        }

        if (rig.cabinetRoot) {
            syncCabinetMaterialsWithTheme(
                rig.cabinetRoot,
                drawersRef.current,
                activeDrawerIdRef.current,
                isDark
            );
        }
    }, [isDark]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        let renderer: THREE.WebGLRenderer;
        try {
            renderer = new THREE.WebGLRenderer({
                alpha: true,
                antialias: true,
                powerPreference: "high-performance",
            });
        } catch {
            queueMicrotask(() => setWebglSupported(false));
            return;
        }

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.08;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.domElement.style.display = "block";
        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();

        // Physically-based studio IBL reflections on beveled aluminum and chrome rails
        const pmremGenerator = new THREE.PMREMGenerator(renderer);
        const roomEnvironment = new RoomEnvironment();
        const envRenderTarget = pmremGenerator.fromScene(roomEnvironment, 0.04);
        scene.environment = envRenderTarget.texture;
        scene.environmentIntensity = isDark ? 0.62 : 0.92;
        roomEnvironment.dispose();

        const camera = new THREE.PerspectiveCamera(
            layout === "vault" ? 32 : 34,
            (container.clientWidth || 1) / (container.clientHeight || 1),
            0.1,
            60
        );
        camera.position.set(
            layout === "vault" ? 2.85 : 3.25,
            layout === "vault" ? 1.55 : 1.75,
            layout === "vault" ? 5.15 : 5.45
        );

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.06;
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.minPolarAngle = Math.PI / 4.2;
        controls.maxPolarAngle = Math.PI / 2.05;
        controls.target.set(0, -0.02, 0.18);
        controls.update();

        const keyLight = new THREE.DirectionalLight(0xfffaf2, isDark ? 2.15 : 2.35);
        keyLight.position.set(4.5, 7.2, 5.2);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 20;
        keyLight.shadow.camera.left = -3.4;
        keyLight.shadow.camera.right = 3.4;
        keyLight.shadow.camera.top = 3.4;
        keyLight.shadow.camera.bottom = -3.4;
        keyLight.shadow.bias = -0.0004;
        keyLight.shadow.normalBias = 0.025;
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(
            isDark ? 0xf59e0b : 0xd94e1f,
            isDark ? 1.85 : 0.9
        );
        rimLight.position.set(-4.8, 2.8, -3.4);
        scene.add(rimLight);

        const accentLight = new THREE.PointLight(
            isDark ? 0x10b981 : 0x059669,
            isDark ? 2.2 : 1.05,
            10
        );
        accentLight.position.set(2.8, -0.6, 3.0);
        scene.add(accentLight);

        const stageGroup = new THREE.Group();
        scene.add(stageGroup);

        // Seamless transparent floor catching only real-time directional shadows
        const shadowGeo = new THREE.PlaneGeometry(18, 18);
        const shadowMaterial = new THREE.ShadowMaterial({
            opacity: isDark ? 0.46 : 0.17,
        });
        const shadowCatcher = new THREE.Mesh(shadowGeo, shadowMaterial);
        shadowCatcher.rotation.x = -Math.PI / 2;
        shadowCatcher.position.y = -1.295;
        shadowCatcher.receiveShadow = true;
        stageGroup.add(shadowCatcher);

        // Radial-faded architectural drafting grid grounded directly beneath the cabinet
        const gridTexture = createArchitecturalGridTexture(isDark);
        const gridGeo = new THREE.PlaneGeometry(11.5, 11.5);
        const gridMaterial = new THREE.MeshBasicMaterial({
            map: gridTexture,
            transparent: true,
            opacity: isDark ? 0.6 : 0.72,
            depthWrite: false,
        });
        const gridPlane = new THREE.Mesh(gridGeo, gridMaterial);
        gridPlane.rotation.x = -Math.PI / 2;
        gridPlane.position.y = -1.3;
        stageGroup.add(gridPlane);

        const rig: SceneRig = {
            scene,
            keyLight,
            rimLight,
            accentLight,
            shadowMaterial,
            gridMaterial,
            cabinetRoot: null,
        };
        rigRef.current = rig;

        const drawerNodes: Partial<Record<CabinetDrawerNodeName, THREE.Object3D>> = {};
        const cardStacks: Partial<Record<CabinetDrawerNodeName, THREE.Object3D>> = {};
        let disposed = false;

        const registerCabinetScene = (rootObj: THREE.Object3D) => {
            rootObj.rotation.y = -0.32;
            stageGroup.add(rootObj);
            rig.cabinetRoot = rootObj;
            syncCabinetMaterialsWithTheme(
                rootObj,
                drawersRef.current,
                activeDrawerIdRef.current,
                isDark
            );

            (["drawer_ts", "drawer_sql", "drawer_py"] as const).forEach((nodeName) => {
                const node = rootObj.getObjectByName(nodeName);
                if (node) {
                    drawerNodes[nodeName] = node;
                    const stack = node.getObjectByName(`${nodeName}_cards`);
                    if (stack) {
                        cardStacks[nodeName] = stack;
                    }
                }
            });
            setModelReady(true);
        };

        const loader = new GLTFLoader();
        loader.load(
            CABINET_GLB_PATH,
            (gltf) => {
                if (disposed) return;
                registerCabinetScene(gltf.scene);
            },
            undefined,
            () => {
                if (disposed) return;
                const procedural = buildProceduralCabinetFallback(
                    drawersRef.current,
                    isDark
                );
                registerCabinetScene(procedural);
            }
        );

        // Shift optical center right on wide screens so left editorial HUD stays unobstructed
        const resize = () => {
            const width = container.clientWidth || 1;
            const height = container.clientHeight || 1;
            camera.aspect = width / height;

            if (width >= 1024) {
                const horizontalShift = layout === "vault" ? -width * 0.23 : -width * 0.21;
                const verticalShift = layout === "vault" ? height * 0.02 : -height * 0.01;
                camera.setViewOffset(
                    width,
                    height,
                    horizontalShift,
                    verticalShift,
                    width,
                    height
                );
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
        let hoveredNodeName: CabinetDrawerNodeName | null = null;
        let pointerDownPos = { x: 0, y: 0 };
        const parallaxTarget = { x: 0, y: 0 };

        const updatePointer = (event: PointerEvent) => {
            const rect = renderer.domElement.getBoundingClientRect();
            pointer.x = ((event.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
            pointer.y = -((event.clientY - rect.top) / (rect.height || 1)) * 2 + 1;
            parallaxTarget.x = pointer.x;
            parallaxTarget.y = pointer.y;
        };

        const projectNodeToContainer = (node: THREE.Object3D): { x: number; y: number } => {
            node.getWorldPosition(worldPos);
            worldPos.z += 0.95;
            worldPos.project(camera);
            const width = container.clientWidth || 1;
            const height = container.clientHeight || 1;
            return {
                x: (worldPos.x * 0.5 + 0.5) * width,
                y: (-worldPos.y * 0.5 + 0.5) * height,
            };
        };

        const handlePointerMove = (event: PointerEvent) => {
            if (!rig.cabinetRoot) return;
            updatePointer(event);
            raycaster.setFromCamera(pointer, camera);
            const hits = raycaster.intersectObject(rig.cabinetRoot, true);
            const hitNode = hits.length > 0 ? findDrawerNodeName(hits[0].object) : null;
            hoveredNodeName = hitNode;
            renderer.domElement.style.cursor = hitNode ? "pointer" : "grab";

            if (hitNode) {
                const cfg = drawersRef.current.find((item) => item.nodeName === hitNode);
                const nodeObj = drawerNodes[hitNode];
                if (cfg && nodeObj) {
                    const pos = projectNodeToContainer(nodeObj);
                    const maxX = Math.max((container.clientWidth || 320) - 110, 120);
                    setHoveredHud({
                        drawer: cfg,
                        x: Math.min(Math.max(pos.x, 110), maxX),
                        y: Math.max(pos.y - 16, 48),
                    });
                    return;
                }
            }
            setHoveredHud(null);
        };

        const handlePointerLeave = () => {
            hoveredNodeName = null;
            parallaxTarget.x = 0;
            parallaxTarget.y = 0;
            setHoveredHud(null);
        };

        const handlePointerDown = (event: PointerEvent) => {
            pointerDownPos = { x: event.clientX, y: event.clientY };
        };

        const handlePointerUp = (event: PointerEvent) => {
            if (!rig.cabinetRoot) return;
            const moveDist = Math.hypot(
                event.clientX - pointerDownPos.x,
                event.clientY - pointerDownPos.y
            );
            if (moveDist > 6) return;

            updatePointer(event);
            raycaster.setFromCamera(pointer, camera);
            const hits = raycaster.intersectObject(rig.cabinetRoot, true);
            const hitNode = hits.length > 0 ? findDrawerNodeName(hits[0].object) : null;
            if (hitNode) {
                const cfg = drawersRef.current.find((item) => item.nodeName === hitNode);
                if (cfg) {
                    onSelectRef.current(cfg.id);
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
        let animationId = 0;

        const animate = () => {
            drawersRef.current.forEach((cfg) => {
                const drawerObj = drawerNodes[cfg.nodeName];
                if (!drawerObj) return;

                const isActive = activeDrawerIdRef.current === cfg.id;
                const isHovered = hoveredNodeName === cfg.nodeName;

                let targetZ = 0;
                if (isActive) {
                    targetZ = DRAWER_OPEN_Z;
                } else if (isHovered) {
                    targetZ = DRAWER_PEEK_Z;
                }

                drawerObj.position.z += (targetZ - drawerObj.position.z) * 0.14;

                // Fan and lift indexed code sheets gently upward when a drawer opens
                const stackObj = cardStacks[cfg.nodeName];
                if (stackObj) {
                    const targetY = isActive
                        ? -0.02 + DRAWER_CARDS_LIFT_Y
                        : isHovered
                          ? 0.03
                          : -0.02;
                    const targetRotX = isActive ? -0.14 : isHovered ? -0.04 : 0;
                    stackObj.position.y += (targetY - stackObj.position.y) * 0.12;
                    stackObj.rotation.x += (targetRotX - stackObj.rotation.x) * 0.12;
                }
            });

            if (!prefersReducedMotion) {
                const targetYaw = parallaxTarget.x * 0.075;
                stageGroup.rotation.y += (targetYaw - stageGroup.rotation.y) * 0.05;
            }

            controls.update();
            renderer.render(scene, camera);
            animationId = requestAnimationFrame(animate);
        };

        animationId = requestAnimationFrame(animate);

        return () => {
            disposed = true;
            rigRef.current = null;
            cancelAnimationFrame(animationId);
            resizeObserver.disconnect();
            renderer.domElement.removeEventListener("pointermove", handlePointerMove);
            renderer.domElement.removeEventListener("pointerleave", handlePointerLeave);
            renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
            renderer.domElement.removeEventListener("pointerup", handlePointerUp);
            controls.dispose();

            scene.traverse((obj) => {
                if (obj instanceof THREE.Mesh) {
                    obj.geometry.dispose();
                    const mats = Array.isArray(obj.material)
                        ? obj.material
                        : [obj.material];
                    mats.forEach((mat) => {
                        if ("map" in mat && mat.map instanceof THREE.Texture) {
                            mat.map.dispose();
                        }
                        mat.dispose();
                    });
                }
            });

            envRenderTarget.dispose();
            pmremGenerator.dispose();
            renderer.dispose();
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement);
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [layout]);

    // Functional 2D fallback when WebGL is unavailable on the device
    if (!webglSupported) {
        return (
            <div className={cn("flex h-full w-full items-center justify-end p-6", className)}>
                <div className="w-full max-w-xs space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                        Indeks Laci (2D)
                    </p>
                    {drawers.map((drawer) => {
                        const active = activeDrawerId === drawer.id;
                        return (
                            <button
                                key={drawer.id}
                                type="button"
                                onClick={() => onSelectDrawer(drawer.id)}
                                className={cn(
                                    "flex w-full items-center justify-between border-l-2 bg-surface/80 px-3.5 py-2.5 text-left font-mono text-xs transition-colors",
                                    active
                                        ? "border-primary text-foreground"
                                        : "border-border text-muted-foreground hover:text-foreground"
                                )}
                            >
                                <span>
                                    {drawer.indexCode} · {drawer.label}
                                </span>
                                {typeof drawer.count === "number" && (
                                    <span>{drawer.count}</span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    }

    return (
        <div className={cn("relative h-full w-full", className)}>
            <div ref={containerRef} className="h-full w-full" />

            {!modelReady && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-[18%]">
                    <span className="font-mono text-xs text-muted-foreground">
                        menyiapkan instrumen 3d...
                    </span>
                </div>
            )}

            {/* Minimal architectural pointer callout on drawer hover */}
            {hoveredHud && (
                <div
                    className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full border border-border bg-background/95 px-3 py-1.5 font-mono text-[11px] text-foreground backdrop-blur-sm"
                    style={{
                        left: `${hoveredHud.x}px`,
                        top: `${hoveredHud.y}px`,
                        borderLeftWidth: "3px",
                        borderLeftColor: hoveredHud.drawer.ledColor,
                    }}
                >
                    <div className="flex items-center gap-2 whitespace-nowrap">
                        <span className="text-muted-foreground">
                            {hoveredHud.drawer.indexCode}
                        </span>
                        <span className="font-semibold">{hoveredHud.drawer.label}</span>
                        {typeof hoveredHud.drawer.count === "number" && (
                            <span className="text-muted-foreground">
                                ({hoveredHud.drawer.count})
                            </span>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
