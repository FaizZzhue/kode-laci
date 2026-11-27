"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useTheme } from "next-themes";
import {
    LIGHT_RAYS_FRAGMENT_SHADER,
    LIGHT_RAYS_VERTEX_SHADER,
} from "@/constants/reactbits";
import type { LightRaysOrigin, LightRaysProps } from "@/types/reactbits";

function getOriginCoords(origin: LightRaysOrigin): [number, number] {
    switch (origin) {
        case "top-left":
            return [0.15, 1.0];
        case "top-right":
            return [0.85, 1.0];
        case "bottom-center":
            return [0.5, 0.0];
        case "top-center":
        default:
            return [0.5, 1.0];
    }
}

export function LightRays({
    raysOrigin = "top-center",
    raysColor,
    darkRaysColor = "#f59e0b",
    lightRaysColor = "#d94e1f",
    raysSpeed = 0.95,
    lightSpread = 1.15,
    rayLength = 1.45,
    mouseInfluence = 0.28,
    className = "",
}: LightRaysProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const uniformsRef = useRef<{
        uColor: { value: THREE.Vector3 };
        uIntensity: { value: number };
    } | null>(null);

    const { resolvedTheme } = useTheme();
    const isDark = resolvedTheme === "dark";
    const resolvedColor = raysColor ?? (isDark ? darkRaysColor : lightRaysColor);

    useEffect(() => {
        if (!uniformsRef.current) return;
        const c = new THREE.Color(resolvedColor);
        uniformsRef.current.uColor.value.set(c.r, c.g, c.b);
        uniformsRef.current.uIntensity.value = isDark ? 0.46 : 0.22;
    }, [resolvedColor, isDark]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        let renderer: THREE.WebGLRenderer;
        try {
            renderer = new THREE.WebGLRenderer({
                alpha: true,
                antialias: false,
                powerPreference: "low-power",
            });
        } catch {
            return;
        }

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

        const [ox, oy] = getOriginCoords(raysOrigin);
        const color = new THREE.Color(resolvedColor);

        const uniforms = {
            uTime: { value: 0 },
            uResolution: {
                value: new THREE.Vector2(container.clientWidth || 1, container.clientHeight || 1),
            },
            uOrigin: { value: new THREE.Vector2(ox, oy) },
            uMouse: { value: new THREE.Vector2(0.5, 0.5) },
            uColor: { value: new THREE.Vector3(color.r, color.g, color.b) },
            uSpread: { value: lightSpread },
            uRayLength: { value: rayLength },
            uMouseInfluence: { value: mouseInfluence },
            uIntensity: { value: isDark ? 0.46 : 0.22 },
        };
        uniformsRef.current = {
            uColor: uniforms.uColor,
            uIntensity: uniforms.uIntensity,
        };

        const geometry = new THREE.PlaneGeometry(2, 2);
        const material = new THREE.ShaderMaterial({
            vertexShader: LIGHT_RAYS_VERTEX_SHADER,
            fragmentShader: LIGHT_RAYS_FRAGMENT_SHADER,
            uniforms,
            transparent: true,
            depthWrite: false,
        });

        const mesh = new THREE.Mesh(geometry, material);
        scene.add(mesh);

        const resize = () => {
            const width = container.clientWidth || 1;
            const height = container.clientHeight || 1;
            renderer.setSize(width, height);
            uniforms.uResolution.value.set(width, height);
        };

        resize();
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(container);

        const targetMouse = { x: 0.5, y: 0.5 };
        const handleMouseMove = (event: MouseEvent) => {
            const rect = container.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            targetMouse.x = (event.clientX - rect.left) / rect.width;
            targetMouse.y = 1 - (event.clientY - rect.top) / rect.height;
        };

        window.addEventListener("mousemove", handleMouseMove, { passive: true });

        const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let animationId = 0;
        const start = performance.now();

        const renderFrame = (now: number) => {
            if (!prefersReducedMotion) {
                uniforms.uTime.value = ((now - start) / 1000) * raysSpeed;
                uniforms.uMouse.value.x += (targetMouse.x - uniforms.uMouse.value.x) * 0.06;
                uniforms.uMouse.value.y += (targetMouse.y - uniforms.uMouse.value.y) * 0.06;
            }
            renderer.render(scene, camera);
            animationId = requestAnimationFrame(renderFrame);
        };

        animationId = requestAnimationFrame(renderFrame);

        return () => {
            uniformsRef.current = null;
            cancelAnimationFrame(animationId);
            window.removeEventListener("mousemove", handleMouseMove);
            resizeObserver.disconnect();
            geometry.dispose();
            material.dispose();
            renderer.dispose();
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement);
            }
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [raysOrigin, raysSpeed, lightSpread, rayLength, mouseInfluence]);

    return (
        <div
            ref={containerRef}
            className={`pointer-events-none h-full w-full overflow-hidden ${className}`}
            aria-hidden="true"
        />
    );
}
