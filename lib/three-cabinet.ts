import * as THREE from "three";
import { CABINET_DRAWER_SLOTS } from "@/constants/reactbits";
import type { CabinetDrawerConfig, CabinetDrawerNodeName } from "@/types/reactbits";

export function findDrawerNodeName(object: THREE.Object3D | null): CabinetDrawerNodeName | null {
    let current: THREE.Object3D | null = object;
    while (current) {
        if (
            current.name === "drawer_ts" ||
            current.name === "drawer_sql" ||
            current.name === "drawer_py"
        ) {
            return current.name;
        }
        current = current.parent;
    }
    return null;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");

    if (ctx) {
        const gradient = ctx.createRadialGradient(128, 128, 18, 128, 128, 120);
        gradient.addColorStop(0, "rgba(0, 0, 0, 0.34)");
        gradient.addColorStop(0.55, "rgba(0, 0, 0, 0.12)");
        gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 256, 256);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
}

export function buildProceduralCabinetFallback(
    drawers: readonly CabinetDrawerConfig[],
    isDark: boolean
): THREE.Group {
    const root = new THREE.Group();
    root.name = "procedural_kodelaci_cabinet";

    const frameMaterial = new THREE.MeshStandardMaterial({
        name: "CabinetFrameMat",
        color: isDark ? 0x1c1d22 : 0xd4d4d8,
        roughness: 0.32,
        metalness: 0.78,
    });

    const trimMaterial = new THREE.MeshStandardMaterial({
        name: "CabinetTrimMat",
        color: isDark ? 0x32343c : 0xa1a1aa,
        roughness: 0.25,
        metalness: 0.85,
    });

    const acrylicMaterial = new THREE.MeshStandardMaterial({
        name: "FrostedAcrylicMat",
        color: isDark ? 0x27272a : 0xf4f4f5,
        roughness: 0.18,
        metalness: 0.1,
        transparent: true,
        opacity: 0.85,
    });

    const width = 2.25;
    const height = 2.15;
    const depth = 1.65;
    const wall = 0.1;

    const frameGroup = new THREE.Group();
    frameGroup.name = "cabinet_frame";

    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wall, height, depth), frameMaterial);
    leftWall.position.set(-width / 2 + wall / 2, 0, 0);
    frameGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wall, height, depth), frameMaterial);
    rightWall.position.set(width / 2 - wall / 2, 0, 0);
    frameGroup.add(rightWall);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(width, height, wall), frameMaterial);
    backWall.position.set(0, 0, -depth / 2 + wall / 2);
    frameGroup.add(backWall);

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, wall * 1.15, depth + 0.06), trimMaterial);
    topCap.position.set(0, height / 2 - wall / 2, 0.01);
    frameGroup.add(topCap);

    const bottomBase = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, wall * 1.15, depth + 0.04), trimMaterial);
    bottomBase.position.set(0, -height / 2 + wall / 2, 0.01);
    frameGroup.add(bottomBase);

    for (const dividerY of [0.32, -0.32]) {
        const divider = new THREE.Mesh(
            new THREE.BoxGeometry(width - wall * 1.8, 0.045, depth - wall),
            trimMaterial
        );
        divider.position.set(0, dividerY, 0.02);
        frameGroup.add(divider);
    }

    root.add(frameGroup);

    CABINET_DRAWER_SLOTS.forEach((slot) => {
        const cfg = drawers.find((d) => d.nodeName === slot.nodeName);
        const ledColorHex = cfg ? new THREE.Color(cfg.ledColor) : new THREE.Color(slot.defaultLed);

        const drawerGroup = new THREE.Group();
        drawerGroup.name = slot.nodeName;
        drawerGroup.position.set(0, slot.y, 0);

        const bodyMat = new THREE.MeshStandardMaterial({
            name: `${slot.nodeName}_BodyMat`,
            color: isDark ? 0x22242b : 0xe4e4e7,
            roughness: 0.34,
            metalness: 0.72,
        });

        const ledMat = new THREE.MeshStandardMaterial({
            name: `${slot.nodeName}_LedMat`,
            color: ledColorHex,
            emissive: ledColorHex,
            emissiveIntensity: isDark ? 1.15 : 0.75,
            roughness: 0.2,
            metalness: 0.2,
        });

        const innerWidth = width - wall * 2.3;
        const drawerHeight = 0.54;
        const drawerDepth = depth - wall * 1.4;

        const tray = new THREE.Mesh(
            new THREE.BoxGeometry(innerWidth, 0.05, drawerDepth),
            bodyMat
        );
        tray.position.set(0, -drawerHeight / 2 + 0.04, 0.02);
        drawerGroup.add(tray);

        const frontFace = new THREE.Mesh(
            new THREE.BoxGeometry(innerWidth + 0.03, drawerHeight, 0.08),
            bodyMat
        );
        frontFace.position.set(0, 0, depth / 2 - 0.02);
        drawerGroup.add(frontFace);

        const labelPlate = new THREE.Mesh(
            new THREE.BoxGeometry(0.76, 0.14, 0.02),
            acrylicMaterial
        );
        labelPlate.position.set(-innerWidth / 2 + 0.48, drawerHeight / 2 - 0.13, depth / 2 + 0.025);
        drawerGroup.add(labelPlate);

        const ledStrip = new THREE.Mesh(
            new THREE.BoxGeometry(0.56, 0.032, 0.03),
            ledMat
        );
        ledStrip.position.set(innerWidth / 2 - 0.38, drawerHeight / 2 - 0.1, depth / 2 + 0.025);
        drawerGroup.add(ledStrip);

        const handleBar = new THREE.Mesh(
            new THREE.BoxGeometry(0.68, 0.05, 0.05),
            trimMaterial
        );
        handleBar.position.set(0, -0.05, depth / 2 + 0.075);
        drawerGroup.add(handleBar);

        root.add(drawerGroup);
    });

    return root;
}

export function syncCabinetMaterialsWithTheme(
    cabinetRoot: THREE.Object3D,
    drawers: readonly CabinetDrawerConfig[],
    isDark: boolean
) {
    cabinetRoot.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

        for (const mat of mats) {
            if (!(mat instanceof THREE.MeshStandardMaterial)) continue;

            if (mat.name === "CabinetFrameMat") {
                mat.color.setHex(isDark ? 0x1b1d23 : 0xd4d4d8);
                mat.metalness = isDark ? 0.68 : 0.45;
                mat.roughness = isDark ? 0.34 : 0.28;
            } else if (mat.name === "CabinetTrimMat") {
                mat.color.setHex(isDark ? 0x353844 : 0x9ca3af);
                mat.metalness = 0.82;
                mat.roughness = 0.24;
            } else if (mat.name.endsWith("_BodyMat")) {
                mat.color.setHex(isDark ? 0x22252d : 0xe4e4e7);
                mat.metalness = isDark ? 0.62 : 0.38;
                mat.roughness = isDark ? 0.36 : 0.32;
            } else if (mat.name.endsWith("_LedMat")) {
                const ownerNode = findDrawerNodeName(obj);
                const cfg = drawers.find((d) => d.nodeName === ownerNode);
                if (cfg) {
                    mat.color.set(cfg.ledColor);
                    mat.emissive.set(cfg.ledColor);
                    mat.emissiveIntensity = isDark ? 1.25 : 0.75;
                }
            }
        }
    });
}
