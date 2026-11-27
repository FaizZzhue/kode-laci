"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useTheme } from "next-themes";
import {
    CABINET_GLB_PATH,
    DRAWER_OPEN_Z,
    DRAWER_PEEK_Z,
} from "@/constants/reactbits";
import {
    buildProceduralCabinetFallback,
    createContactShadowTexture,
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
    ambientLight: THREE.AmbientLight;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    accentLight: THREE.PointLight;
    shadowPlane: THREE.Mesh;
    ringMaterial: THREE.MeshStandardMaterial;
    particlesMaterial: THREE.PointsMaterial;
    cabinetRoot: THREE.Object3D | null;
};

export function Cabinet3DCanvas({
    drawers,
    activeDrawerId,
    onSelectDrawer,
    variant = "hero",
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
    const [usingFallbackMesh, setUsingFallbackMesh] = useState(false);
    const [hoveredHud, setHoveredHud] = useState<HoveredDrawerHUD | null>(null);

    useEffect(() => {
        drawersRef.current = drawers;
        if (rigRef.current?.cabinetRoot) {
            syncCabinetMaterialsWithTheme(rigRef.current.cabinetRoot, drawers, isDark);
        }
    }, [drawers, isDark]);

    useEffect(() => {
        activeDrawerIdRef.current = activeDrawerId;
    }, [activeDrawerId]);

    useEffect(() => {
        onSelectRef.current = onSelectDrawer;
    }, [onSelectDrawer]);

    // Sinkronisasi tema langsung pada scene & material tanpa me-rebuild WebGLRenderer
    useEffect(() => {
        const rig = rigRef.current;
        if (!rig) return;

        rig.scene.background = null;
        rig.ambientLight.intensity = isDark ? 1.0 : 1.45;
        rig.keyLight.intensity = isDark ? 2.1 : 2.5;
        rig.rimLight.color.setHex(isDark ? 0xf59e0b : 0xd94e1f);
        rig.rimLight.intensity = isDark ? 2.0 : 1.15;
        rig.accentLight.color.setHex(isDark ? 0x10b981 : 0x059669);
        rig.accentLight.intensity = isDark ? 2.6 : 1.4;
        (rig.shadowPlane.material as THREE.MeshBasicMaterial).opacity = isDark ? 0.35 : 0.72;
        rig.ringMaterial.color.setHex(isDark ? 0xf59e0b : 0xd94e1f);
        rig.ringMaterial.opacity = isDark ? 0.45 : 0.3;
        rig.particlesMaterial.color.setHex(isDark ? 0x10b981 : 0x059669);

        if (rig.cabinetRoot) {
            syncCabinetMaterialsWithTheme(rig.cabinetRoot, drawersRef.current, isDark);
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
        renderer.toneMappingExposure = 1.15;
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(
            variant === "mini" ? 39 : 35,
            (container.clientWidth || 1) / (container.clientHeight || 1),
            0.1,
            50
        );
        camera.position.set(
            variant === "mini" ? 3.05 : 3.3,
            variant === "mini" ? 1.85 : 2.0,
            variant === "mini" ? 4.05 : 4.2
        );

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.06;
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.minPolarAngle = Math.PI / 4.2;
        controls.maxPolarAngle = Math.PI / 2.02;
        controls.target.set(0, 0.04, 0.14);
        controls.update();

        const ambientLight = new THREE.AmbientLight(0xffffff, isDark ? 1.0 : 1.45);
        scene.add(ambientLight);

        const keyLight = new THREE.DirectionalLight(0xfff7ed, isDark ? 2.1 : 2.5);
        keyLight.position.set(4, 6, 5);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(isDark ? 0xf59e0b : 0xd94e1f, isDark ? 2.0 : 1.15);
        rimLight.position.set(-4.2, 2.5, -3.2);
        scene.add(rimLight);

        const accentLight = new THREE.PointLight(isDark ? 0x10b981 : 0x059669, isDark ? 2.6 : 1.4, 9);
        accentLight.position.set(2.5, -0.7, 2.6);
        scene.add(accentLight);

        const stageGroup = new THREE.Group();
        scene.add(stageGroup);

        // Bayangan kontak lembut di bawah kaki kabinet (terutama jelas di Light Mode)
        const shadowTexture = createContactShadowTexture();
        const shadowGeo = new THREE.PlaneGeometry(3.8, 3.8);
        const shadowMat = new THREE.MeshBasicMaterial({
            map: shadowTexture,
            transparent: true,
            opacity: isDark ? 0.35 : 0.72,
            depthWrite: false,
        });
        const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
        shadowPlane.rotation.x = -Math.PI / 2;
        shadowPlane.position.y = -1.16;
        stageGroup.add(shadowPlane);

        // Cincin orbital & partikel aksen prosedural Three.js
        const ringGeo = new THREE.TorusGeometry(2.05, 0.011, 12, 96);
        const ringMaterial = new THREE.MeshStandardMaterial({
            color: isDark ? 0xf59e0b : 0xd94e1f,
            emissive: 0xd94e1f,
            emissiveIntensity: 0.25,
            roughness: 0.3,
            metalness: 0.8,
            transparent: true,
            opacity: isDark ? 0.45 : 0.3,
        });
        const orbitalRing = new THREE.Mesh(ringGeo, ringMaterial);
        orbitalRing.rotation.x = Math.PI / 2.25;
        orbitalRing.rotation.y = 0.24;
        orbitalRing.position.y = -0.38;
        stageGroup.add(orbitalRing);

        const particleCount = variant === "mini" ? 28 : 48;
        const positions = new Float32Array(particleCount * 3);
        for (let i = 0; i < particleCount; i++) {
            const angle = (i / particleCount) * Math.PI * 2;
            const radius = 1.85 + (i % 5) * 0.24;
            positions[i * 3] = Math.cos(angle) * radius;
            positions[i * 3 + 1] = ((i % 7) - 3) * 0.35;
            positions[i * 3 + 2] = Math.sin(angle) * radius;
        }
        const particlesGeo = new THREE.BufferGeometry();
        particlesGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        const particlesMaterial = new THREE.PointsMaterial({
            color: isDark ? 0x10b981 : 0x059669,
            size: 0.05,
            transparent: true,
            opacity: 0.72,
        });
        const particles = new THREE.Points(particlesGeo, particlesMaterial);
        stageGroup.add(particles);

        const rig: SceneRig = {
            scene,
            ambientLight,
            keyLight,
            rimLight,
            accentLight,
            shadowPlane,
            ringMaterial,
            particlesMaterial,
            cabinetRoot: null,
        };
        rigRef.current = rig;

        const drawerNodes: Partial<Record<CabinetDrawerNodeName, THREE.Object3D>> = {};
        let disposed = false;

        const registerCabinetScene = (rootObj: THREE.Object3D) => {
            rootObj.rotation.y = -0.26;
            stageGroup.add(rootObj);
            rig.cabinetRoot = rootObj;
            syncCabinetMaterialsWithTheme(rootObj, drawersRef.current, isDark);

            (["drawer_ts", "drawer_sql", "drawer_py"] as const).forEach((nodeName) => {
                const node = rootObj.getObjectByName(nodeName);
                if (node) {
                    drawerNodes[nodeName] = node;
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
                // Fallback prosedural otomatis jika file .glb gagal dimuat
                const procedural = buildProceduralCabinetFallback(drawersRef.current, isDark);
                setUsingFallbackMesh(true);
                registerCabinetScene(procedural);
            }
        );

        const resize = () => {
            const width = container.clientWidth || 1;
            const height = container.clientHeight || 1;
            camera.aspect = width / height;
            camera.updateProjectionMatrix();
            renderer.setSize(width, height);
        };

        resize();
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(container);

        // Interaksi THREE.Raycaster untuk hover tooltip & klik laci 3D
        const raycaster = new THREE.Raycaster();
        const pointer = new THREE.Vector2();
        const worldPos = new THREE.Vector3();
        let hoveredNodeName: CabinetDrawerNodeName | null = null;
        let pointerDownPos = { x: 0, y: 0 };

        const updatePointer = (event: PointerEvent) => {
            const rect = renderer.domElement.getBoundingClientRect();
            pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
            pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
        };

        const projectNodeToContainer = (node: THREE.Object3D): { x: number; y: number } => {
            node.getWorldPosition(worldPos);
            worldPos.z += 0.85;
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
                    setHoveredHud({ drawer: cfg, x: pos.x, y: pos.y });
                    return;
                }
            }
            setHoveredHud(null);
        };

        const handlePointerLeave = () => {
            hoveredNodeName = null;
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

        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let animationId = 0;
        const clock = new THREE.Clock();

        const animate = () => {
            const elapsed = clock.getElapsedTime();

            drawersRef.current.forEach((cfg) => {
                const drawerObj = drawerNodes[cfg.nodeName];
                if (!drawerObj) return;

                let targetZ = 0;
                if (activeDrawerIdRef.current === cfg.id) {
                    targetZ = DRAWER_OPEN_Z;
                } else if (hoveredNodeName === cfg.nodeName) {
                    targetZ = DRAWER_PEEK_Z;
                }

                drawerObj.position.z += (targetZ - drawerObj.position.z) * 0.14;
            });

            if (!prefersReducedMotion) {
                orbitalRing.rotation.z = elapsed * 0.14;
                particles.rotation.y = elapsed * 0.07;
                if (rig.cabinetRoot) {
                    rig.cabinetRoot.position.y = Math.sin(elapsed * 1.35) * 0.03;
                }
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
                if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
                    obj.geometry.dispose();
                    if (Array.isArray(obj.material)) {
                        obj.material.forEach((mat) => {
                            if ("map" in mat && mat.map instanceof THREE.Texture) {
                                mat.map.dispose();
                            }
                            mat.dispose();
                        });
                    } else {
                        if ("map" in obj.material && obj.material.map instanceof THREE.Texture) {
                            obj.material.map.dispose();
                        }
                        obj.material.dispose();
                    }
                }
            });

            shadowTexture.dispose();
            renderer.dispose();
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement);
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [variant]);

    // Fallback UI 2D jika WebGL tidak tersedia di perangkat
    if (!webglSupported) {
        return (
            <div
                className={cn(
                    "space-y-3 rounded-2xl border border-border bg-card/85 p-4 backdrop-blur-xs",
                    className
                )}
            >
                <p className="font-mono text-[11px] text-muted-foreground">
                    Mode 2D · Pilih Laci Kode
                </p>
                <div className="grid gap-2">
                    {drawers.map((drawer) => {
                        const active = activeDrawerId === drawer.id;
                        return (
                            <button
                                key={drawer.id}
                                type="button"
                                onClick={() => onSelectDrawer(drawer.id)}
                                className={cn(
                                    "flex items-center justify-between rounded-lg border px-3 py-2 text-left font-mono text-xs transition-colors",
                                    active
                                        ? "border-primary bg-primary/10 text-foreground"
                                        : "border-border bg-surface text-muted-foreground hover:text-foreground"
                                )}
                            >
                                <span className="flex items-center gap-2">
                                    <span
                                        className="h-2 w-2 rounded-full"
                                        style={{ backgroundColor: drawer.ledColor }}
                                    />
                                    <span>{drawer.label}</span>
                                </span>
                                {typeof drawer.count === "number" && (
                                    <span className="text-[11px]">{drawer.count}</span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>
        );
    }

    return (
        <div
            className={cn(
                "relative w-full overflow-hidden rounded-2xl border border-border bg-card/65 backdrop-blur-xs",
                variant === "mini" ? "h-[210px]" : "h-[300px] sm:h-[340px]",
                className
            )}
        >
            <div ref={containerRef} className="h-full w-full" />

            {!modelReady && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-xs text-muted-foreground">
                    memuat lemari arsip 3d...
                </div>
            )}

            {/* HUD Tooltip Melayang Saat Laci 3D Di-hover */}
            {hoveredHud && (
                <div
                    className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-lg border border-border bg-popover/95 px-2.5 py-1.5 font-mono text-[11px] text-popover-foreground shadow-md backdrop-blur-sm"
                    style={{
                        left: `${Math.min(Math.max(hoveredHud.x, 76), 280)}px`,
                        top: `${Math.max(hoveredHud.y - 10, 44)}px`,
                    }}
                >
                    <div className="flex items-center gap-2">
                        <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: hoveredHud.drawer.ledColor }}
                        />
                        <span className="font-semibold">{hoveredHud.drawer.label}</span>
                        {typeof hoveredHud.drawer.count === "number" && (
                            <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] text-secondary-foreground">
                                {hoveredHud.drawer.count} snippet
                            </span>
                        )}
                    </div>
                </div>
            )}

            <div className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-2 rounded-md border border-border bg-card/85 px-2.5 py-1 font-mono text-[10px] text-muted-foreground backdrop-blur-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-led-public" />
                <span>
                    {usingFallbackMesh ? "procedural 3d" : "kodelaci.glb"} · klik laci
                </span>
            </div>

            {/* Tombol akses cepat laci untuk aksesibilitas keyboard & layar sentuh */}
            <div className="absolute right-2.5 bottom-2.5 left-2.5 flex flex-wrap items-center justify-center gap-1.5">
                {drawers.map((drawer) => {
                    const active = activeDrawerId === drawer.id;
                    return (
                        <button
                            key={drawer.id}
                            type="button"
                            onClick={() => onSelectDrawer(drawer.id)}
                            className={cn(
                                "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[10px] backdrop-blur-sm transition-colors",
                                active
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-card/85 text-foreground hover:border-primary/40"
                            )}
                        >
                            <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{
                                    backgroundColor: active ? "#ffffff" : drawer.ledColor,
                                }}
                            />
                            <span>{drawer.badge}</span>
                            {typeof drawer.count === "number" && (
                                <span className="opacity-75">({drawer.count})</span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
