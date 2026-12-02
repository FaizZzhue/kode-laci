"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useTheme } from "next-themes";
import { DEFAULT_CARTRIDGE_META } from "@/constants/reactbits";
import {
    buildSystemAnatomy, buildVaultLock, findAnatomyModuleId,
    syncSystemAnatomyWithState, syncVaultLockWithTheme,
} from "@/lib/three-artifacts";
import { buildCodeCartridge, syncCartridgeWithState } from "@/lib/three-cartridge";
import { createStudioScene, disposeStudioScene, syncStudioTheme, type StudioSceneHandle } from "@/lib/three-studio";
import { cn } from "@/lib/utils";
import type { AnatomyModuleId, CartridgeArtifactMeta, SpatialArtifactCanvasProps, VaultLockMode } from "@/types/reactbits";

type ArtifactRig = { studio: StudioSceneHandle; artifactRoot: THREE.Group };

export function SpatialArtifactCanvas(props: SpatialArtifactCanvasProps) {
    const {
        variant, align = "right", cartridgeMeta = DEFAULT_CARTRIDGE_META,
        vaultMode = "login", activeModuleId = "fts", onSelectModule, className = "",
    } = props;

    const containerRef = useRef<HTMLDivElement | null>(null);
    const rigRef = useRef<ArtifactRig | null>(null);
    const cartridgeMetaRef = useRef<CartridgeArtifactMeta>(cartridgeMeta);
    const vaultModeRef = useRef<VaultLockMode>(vaultMode);
    const activeModuleRef = useRef<AnatomyModuleId>(activeModuleId);
    const onSelectModuleRef = useRef(onSelectModule);

    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";
    const [webglSupported, setWebglSupported] = useState(true);

    const { title: metaTitle, language: metaLanguage, slugLabel: metaSlug, isPublic: metaIsPublic, subtitle: metaSubtitle } = cartridgeMeta;

    useEffect(() => { onSelectModuleRef.current = onSelectModule; }, [onSelectModule]);

    useEffect(() => {
        cartridgeMetaRef.current = { title: metaTitle, language: metaLanguage, slugLabel: metaSlug, isPublic: metaIsPublic, subtitle: metaSubtitle };
        vaultModeRef.current = vaultMode;
        activeModuleRef.current = activeModuleId;

        const rig = rigRef.current;
        if (!rig) return;
        if (variant === "cartridge") syncCartridgeWithState(rig.artifactRoot, cartridgeMetaRef.current, isDark);
        else if (variant === "vault-lock") syncVaultLockWithTheme(rig.artifactRoot, vaultMode, isDark);
        else syncSystemAnatomyWithState(rig.artifactRoot, activeModuleId, isDark);
    }, [variant, metaTitle, metaLanguage, metaSlug, metaIsPublic, metaSubtitle, vaultMode, activeModuleId, isDark]);

    useEffect(() => {
        if (rigRef.current) syncStudioTheme(rigRef.current.studio, isDark);
    }, [isDark]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const cameraPos: [number, number, number] =
            variant === "cartridge" ? [1.6, 1.05, 4.45]
            : variant === "vault-lock" ? [-1.35, 0.95, 4.75]
            : [2.95, 1.65, 4.85];

        const studio = createStudioScene({
            container, isDark, fov: variant === "anatomy" ? 34 : 33, cameraPos,
            maxPolarAngle: Math.PI / 1.95, floorY: variant === "cartridge" ? -1.16 : -1.32,
            gridSize: 10.5, shadowExtent: 3.2,
        });

        if (!studio) {
            queueMicrotask(() => setWebglSupported(false));
            return;
        }

        const artifactRoot =
            variant === "cartridge" ? buildCodeCartridge(cartridgeMetaRef.current, isDark)
            : variant === "vault-lock" ? buildVaultLock(vaultModeRef.current, isDark)
            : buildSystemAnatomy(activeModuleRef.current, isDark);

        artifactRoot.rotation.y = variant === "cartridge" ? -0.22 : variant === "vault-lock" ? 0.24 : -0.34;
        studio.stageGroup.add(artifactRoot);
        rigRef.current = { studio, artifactRoot };

        const resize = () => {
            const w = container.clientWidth || 1;
            const h = container.clientHeight || 1;
            studio.camera.aspect = w / h;
            if (w >= 1024 && align !== "center") {
                studio.camera.setViewOffset(w, h, w * (align === "right" ? -0.22 : 0.22), 0, w, h);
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
        const parallax = { x: 0, y: 0 };
        let hoveredModule: AnatomyModuleId | null = null;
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
            if (variant !== "anatomy") {
                studio.renderer.domElement.style.cursor = "grab";
                return;
            }
            raycaster.setFromCamera(pointer, studio.camera);
            const hitId = findAnatomyModuleId(raycaster.intersectObject(artifactRoot, true)[0]?.object ?? null);
            hoveredModule = hitId;
            studio.renderer.domElement.style.cursor = hitId ? "pointer" : "grab";
        };

        const handlePointerLeave = () => { parallax.x = 0; parallax.y = 0; hoveredModule = null; };
        const handlePointerDown = (event: PointerEvent) => { pointerDownPos = { x: event.clientX, y: event.clientY }; };

        const handlePointerUp = (event: PointerEvent) => {
            if (variant !== "anatomy" || !onSelectModuleRef.current) return;
            if (Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y) > 6) return;
            updatePointer(event);
            raycaster.setFromCamera(pointer, studio.camera);
            const hitId = findAnatomyModuleId(raycaster.intersectObject(artifactRoot, true)[0]?.object ?? null);
            if (hitId) onSelectModuleRef.current(hitId);
        };

        const domEl = studio.renderer.domElement;
        domEl.addEventListener("pointermove", handlePointerMove);
        domEl.addEventListener("pointerleave", handlePointerLeave);
        domEl.addEventListener("pointerdown", handlePointerDown);
        domEl.addEventListener("pointerup", handlePointerUp);

        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        // Pause render loop while scrolled off-screen to avoid background GPU load
        let isVisible = true;
        const intersectionObserver = new IntersectionObserver(
            (entries) => { isVisible = entries[0]?.isIntersecting ?? true; },
            { threshold: 0.02 }
        );
        intersectionObserver.observe(container);

        const latchObj = artifactRoot.getObjectByName("cartridge_latch");
        const outerRing = artifactRoot.getObjectByName("vault_ring_outer");
        const innerRing = artifactRoot.getObjectByName("vault_ring_inner");
        const anatomyLayers = ["anatomy_fts", "anatomy_vault", "anatomy_fork"]
            .map((name) => artifactRoot.getObjectByName(name))
            .filter((layer): layer is THREE.Object3D => Boolean(layer));

        let animationId = 0;
        const clock = new THREE.Clock();

        const animate = () => {
            animationId = requestAnimationFrame(animate);
            if (!isVisible) return;

            const elapsed = clock.getElapsedTime();
            if (variant === "cartridge") {
                if (!prefersReducedMotion) artifactRoot.position.y = Math.sin(elapsed * 1.35) * 0.05;
                if (latchObj) {
                    const targetRot = cartridgeMetaRef.current.isPublic ? Math.PI / 2.2 : 0;
                    latchObj.rotation.y += (targetRot - latchObj.rotation.y) * 0.14;
                }
            } else if (variant === "vault-lock" && !prefersReducedMotion) {
                const dir = vaultModeRef.current === "register" ? 1 : -1;
                if (outerRing) outerRing.rotation.z = elapsed * 0.16 * dir;
                if (innerRing) innerRing.rotation.z = -elapsed * 0.28 * dir;
            } else if (variant === "anatomy") {
                anatomyLayers.forEach((layer) => {
                    const modId = layer.userData.moduleId as AnatomyModuleId;
                    const tz = activeModuleRef.current === modId ? 0.56 : hoveredModule === modId ? 0.18 : 0;
                    layer.position.z += (tz - layer.position.z) * 0.14;
                });
            }

            if (!prefersReducedMotion) {
                studio.stageGroup.rotation.y += (parallax.x * 0.08 - studio.stageGroup.rotation.y) * 0.05;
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
        // WebGLRenderer initializes per variant/align; theme and metadata updates sync in-place via rigRef.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [variant, align]);

    if (!webglSupported) return null;

    return (
        <div className={cn("relative h-full w-full", className)}>
            <div ref={containerRef} className="h-full w-full" />
        </div>
    );
}
