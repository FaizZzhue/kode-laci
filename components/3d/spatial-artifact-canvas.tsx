"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { useTheme } from "next-themes";
import {
    buildCodeCartridge,
    buildSystemAnatomy,
    buildVaultLock,
    findAnatomyModuleId,
    syncCartridgeWithState,
    syncSystemAnatomyWithState,
    syncVaultLockWithTheme,
} from "@/lib/three-artifacts";
import { createArchitecturalGridTexture } from "@/lib/three-cabinet";
import { cn } from "@/lib/utils";
import type {
    AnatomyModuleId,
    CartridgeArtifactMeta,
    SpatialArtifactCanvasProps,
    VaultLockMode,
} from "@/types/reactbits";

type ArtifactRig = {
    scene: THREE.Scene;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    accentLight: THREE.PointLight;
    shadowMaterial: THREE.ShadowMaterial;
    gridMaterial: THREE.MeshBasicMaterial;
    artifactRoot: THREE.Group;
};

const DEFAULT_CARTRIDGE_META: CartridgeArtifactMeta = {
    title: "KodeLaci Snippet",
    language: "TypeScript",
    slugLabel: "draft private",
    isPublic: false,
};

/**
 * Reusable frameless PBR 3D stage powering Code Cartridges, Vault Locks, and System Anatomy
 * across non-hero pages with the exact same studio lighting and transparent shadow floor.
 */
export function SpatialArtifactCanvas({
    variant,
    align = "right",
    cartridgeMeta = DEFAULT_CARTRIDGE_META,
    vaultMode = "login",
    activeModuleId = "fts",
    onSelectModule,
    className = "",
}: SpatialArtifactCanvasProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const rigRef = useRef<ArtifactRig | null>(null);
    const cartridgeMetaRef = useRef<CartridgeArtifactMeta>(cartridgeMeta);
    const vaultModeRef = useRef<VaultLockMode>(vaultMode);
    const activeModuleRef = useRef<AnatomyModuleId>(activeModuleId);
    const onSelectModuleRef = useRef(onSelectModule);

    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";
    const [webglSupported, setWebglSupported] = useState(true);

    const metaTitle = cartridgeMeta.title;
    const metaLanguage = cartridgeMeta.language;
    const metaSlug = cartridgeMeta.slugLabel;
    const metaIsPublic = cartridgeMeta.isPublic;
    const metaSubtitle = cartridgeMeta.subtitle;

    useEffect(() => {
        onSelectModuleRef.current = onSelectModule;
    }, [onSelectModule]);

    useEffect(() => {
        cartridgeMetaRef.current = {
            title: metaTitle,
            language: metaLanguage,
            slugLabel: metaSlug,
            isPublic: metaIsPublic,
            subtitle: metaSubtitle,
        };
        vaultModeRef.current = vaultMode;
        activeModuleRef.current = activeModuleId;

        const rig = rigRef.current;
        if (!rig) return;

        if (variant === "cartridge") {
            syncCartridgeWithState(rig.artifactRoot, cartridgeMetaRef.current, isDark);
        } else if (variant === "vault-lock") {
            syncVaultLockWithTheme(rig.artifactRoot, vaultMode, isDark);
        } else if (variant === "anatomy") {
            syncSystemAnatomyWithState(rig.artifactRoot, activeModuleId, isDark);
        }
    }, [
        variant,
        metaTitle,
        metaLanguage,
        metaSlug,
        metaIsPublic,
        metaSubtitle,
        vaultMode,
        activeModuleId,
        isDark,
    ]);

    // Sync scene studio lights, shadow opacity, and floor grid on theme switch
    useEffect(() => {
        const rig = rigRef.current;
        if (!rig) return;

        rig.scene.environmentIntensity = isDark ? 0.62 : 0.92;
        rig.keyLight.intensity = isDark ? 2.1 : 2.35;
        rig.rimLight.color.setHex(isDark ? 0xf59e0b : 0xd94e1f);
        rig.rimLight.intensity = isDark ? 1.75 : 0.85;
        rig.accentLight.color.setHex(isDark ? 0x10b981 : 0x059669);
        rig.accentLight.intensity = isDark ? 2.1 : 1.0;
        rig.shadowMaterial.opacity = isDark ? 0.44 : 0.16;

        const prevGrid = rig.gridMaterial.map;
        rig.gridMaterial.map = createArchitecturalGridTexture(isDark);
        rig.gridMaterial.opacity = isDark ? 0.56 : 0.68;
        rig.gridMaterial.needsUpdate = true;
        if (prevGrid) {
            prevGrid.dispose();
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
            variant === "anatomy" ? 34 : 33,
            (container.clientWidth || 1) / (container.clientHeight || 1),
            0.1,
            50
        );

        if (variant === "cartridge") {
            camera.position.set(1.6, 1.05, 4.45);
        } else if (variant === "vault-lock") {
            camera.position.set(-1.35, 0.95, 4.75);
        } else {
            camera.position.set(2.95, 1.65, 4.85);
        }

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.06;
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.minPolarAngle = Math.PI / 4.2;
        controls.maxPolarAngle = Math.PI / 1.95;
        controls.target.set(0, 0, 0);
        controls.update();

        const keyLight = new THREE.DirectionalLight(0xfffaf2, isDark ? 2.1 : 2.35);
        keyLight.position.set(4.2, 6.8, 5.0);
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 18;
        keyLight.shadow.camera.left = -3.2;
        keyLight.shadow.camera.right = 3.2;
        keyLight.shadow.camera.top = 3.2;
        keyLight.shadow.camera.bottom = -3.2;
        keyLight.shadow.bias = -0.0004;
        keyLight.shadow.normalBias = 0.02;
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(
            isDark ? 0xf59e0b : 0xd94e1f,
            isDark ? 1.75 : 0.85
        );
        rimLight.position.set(-4.5, 2.5, -3.2);
        scene.add(rimLight);

        const accentLight = new THREE.PointLight(
            isDark ? 0x10b981 : 0x059669,
            isDark ? 2.1 : 1.0,
            9
        );
        accentLight.position.set(2.5, -0.5, 2.8);
        scene.add(accentLight);

        const stageGroup = new THREE.Group();
        scene.add(stageGroup);

        const floorY = variant === "cartridge" ? -1.16 : -1.32;

        const shadowMaterial = new THREE.ShadowMaterial({
            opacity: isDark ? 0.44 : 0.16,
        });
        const shadowCatcher = new THREE.Mesh(
            new THREE.PlaneGeometry(16, 16),
            shadowMaterial
        );
        shadowCatcher.rotation.x = -Math.PI / 2;
        shadowCatcher.position.y = floorY + 0.005;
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
            new THREE.PlaneGeometry(10.5, 10.5),
            gridMaterial
        );
        gridPlane.rotation.x = -Math.PI / 2;
        gridPlane.position.y = floorY;
        stageGroup.add(gridPlane);

        let artifactRoot: THREE.Group;
        if (variant === "cartridge") {
            artifactRoot = buildCodeCartridge(cartridgeMetaRef.current, isDark);
            artifactRoot.rotation.y = -0.22;
        } else if (variant === "vault-lock") {
            artifactRoot = buildVaultLock(vaultModeRef.current, isDark);
            artifactRoot.rotation.y = 0.24;
        } else {
            artifactRoot = buildSystemAnatomy(activeModuleRef.current, isDark);
            artifactRoot.rotation.y = -0.34;
        }
        stageGroup.add(artifactRoot);

        rigRef.current = {
            scene,
            keyLight,
            rimLight,
            accentLight,
            shadowMaterial,
            gridMaterial,
            artifactRoot,
        };

        const resize = () => {
            const width = container.clientWidth || 1;
            const height = container.clientHeight || 1;
            camera.aspect = width / height;

            if (width >= 1024 && align !== "center") {
                const shiftRatio = align === "right" ? -0.22 : 0.22;
                camera.setViewOffset(
                    width,
                    height,
                    width * shiftRatio,
                    0,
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
        const parallax = { x: 0, y: 0 };
        let hoveredModule: AnatomyModuleId | null = null;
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
            if (variant !== "anatomy") {
                renderer.domElement.style.cursor = "grab";
                return;
            }
            raycaster.setFromCamera(pointer, camera);
            const hits = raycaster.intersectObject(artifactRoot, true);
            const hitId = hits.length > 0 ? findAnatomyModuleId(hits[0].object) : null;
            hoveredModule = hitId;
            renderer.domElement.style.cursor = hitId ? "pointer" : "grab";
        };

        const handlePointerLeave = () => {
            parallax.x = 0;
            parallax.y = 0;
            hoveredModule = null;
        };

        const handlePointerDown = (event: PointerEvent) => {
            pointerDownPos = { x: event.clientX, y: event.clientY };
        };

        const handlePointerUp = (event: PointerEvent) => {
            if (variant !== "anatomy" || !onSelectModuleRef.current) return;
            const moveDist = Math.hypot(
                event.clientX - pointerDownPos.x,
                event.clientY - pointerDownPos.y
            );
            if (moveDist > 6) return;

            updatePointer(event);
            raycaster.setFromCamera(pointer, camera);
            const hits = raycaster.intersectObject(artifactRoot, true);
            const hitId = hits.length > 0 ? findAnatomyModuleId(hits[0].object) : null;
            if (hitId) {
                onSelectModuleRef.current(hitId);
            }
        };

        renderer.domElement.addEventListener("pointermove", handlePointerMove);
        renderer.domElement.addEventListener("pointerleave", handlePointerLeave);
        renderer.domElement.addEventListener("pointerdown", handlePointerDown);
        renderer.domElement.addEventListener("pointerup", handlePointerUp);

        const prefersReducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches;

        // Pause animation loop while scrolled off-screen to keep GPU overhead near zero
        let isVisible = true;
        const intersectionObserver = new IntersectionObserver(
            (entries) => {
                isVisible = entries[0]?.isIntersecting ?? true;
            },
            { threshold: 0.02 }
        );
        intersectionObserver.observe(container);

        const latchObj = artifactRoot.getObjectByName("cartridge_latch");
        const outerRing = artifactRoot.getObjectByName("vault_ring_outer");
        const innerRing = artifactRoot.getObjectByName("vault_ring_inner");
        const anatomyLayers = [
            artifactRoot.getObjectByName("anatomy_fts"),
            artifactRoot.getObjectByName("anatomy_vault"),
            artifactRoot.getObjectByName("anatomy_fork"),
        ].filter((layer): layer is THREE.Object3D => Boolean(layer));

        let animationId = 0;
        const clock = new THREE.Clock();

        const animate = () => {
            animationId = requestAnimationFrame(animate);
            if (!isVisible) return;

            const elapsed = clock.getElapsedTime();

            if (variant === "cartridge") {
                if (!prefersReducedMotion) {
                    artifactRoot.position.y = Math.sin(elapsed * 1.35) * 0.05;
                }
                if (latchObj) {
                    const targetLatchRot = cartridgeMetaRef.current.isPublic
                        ? Math.PI / 2.2
                        : 0;
                    latchObj.rotation.y += (targetLatchRot - latchObj.rotation.y) * 0.14;
                }
            } else if (variant === "vault-lock") {
                if (!prefersReducedMotion) {
                    const dir = vaultModeRef.current === "register" ? 1 : -1;
                    if (outerRing) {
                        outerRing.rotation.z = elapsed * 0.16 * dir;
                    }
                    if (innerRing) {
                        innerRing.rotation.z = -elapsed * 0.28 * dir;
                    }
                }
            } else if (variant === "anatomy") {
                anatomyLayers.forEach((layer) => {
                    const modId = layer.userData.moduleId as AnatomyModuleId;
                    const isActive = activeModuleRef.current === modId;
                    const isHovered = hoveredModule === modId;
                    const targetZ = isActive ? 0.56 : isHovered ? 0.18 : 0;
                    layer.position.z += (targetZ - layer.position.z) * 0.14;
                });
            }

            if (!prefersReducedMotion) {
                const targetYaw = parallax.x * 0.08;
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

            envRT.dispose();
            pmremGenerator.dispose();
            renderer.dispose();
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement);
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [variant, align]);

    if (!webglSupported) {
        return null;
    }

    return (
        <div className={cn("relative h-full w-full", className)}>
            <div ref={containerRef} className="h-full w-full" />
        </div>
    );
}
