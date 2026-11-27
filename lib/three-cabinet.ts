import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CABINET_DRAWER_SLOTS } from "@/constants/reactbits";
import type { CabinetDrawerConfig, CabinetDrawerNodeName } from "@/types/reactbits";

export function findDrawerNodeName(
    object: THREE.Object3D | null
): CabinetDrawerNodeName | null {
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

/**
 * Generates a radial-faded architectural drafting grid texture so the studio floor
 * blends seamlessly into the page background without visible rectangular bounds.
 */
export function createArchitecturalGridTexture(isDark: boolean): THREE.CanvasTexture {
    const size = 1024;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");

    if (ctx) {
        ctx.clearRect(0, 0, size, size);

        const step = 64;
        ctx.strokeStyle = isDark
            ? "rgba(255, 255, 255, 0.16)"
            : "rgba(20, 22, 25, 0.14)";
        ctx.lineWidth = 1;

        for (let i = 0; i <= size; i += step) {
            ctx.beginPath();
            ctx.moveTo(i, 0);
            ctx.lineTo(i, size);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(0, i);
            ctx.lineTo(size, i);
            ctx.stroke();
        }

        // Crosshair ticks at grid intersections
        ctx.strokeStyle = isDark
            ? "rgba(245, 158, 11, 0.35)"
            : "rgba(217, 78, 31, 0.35)";
        ctx.lineWidth = 1.5;
        for (let x = step; x < size; x += step * 2) {
            for (let y = step; y < size; y += step * 2) {
                ctx.beginPath();
                ctx.moveTo(x - 5, y);
                ctx.lineTo(x + 5, y);
                ctx.moveTo(x, y - 5);
                ctx.lineTo(x, y + 5);
                ctx.stroke();
            }
        }

        // Smooth radial alpha mask so grid dissolves organically at edges
        ctx.globalCompositeOperation = "destination-in";
        const mask = ctx.createRadialGradient(
            size / 2,
            size / 2,
            size * 0.08,
            size / 2,
            size / 2,
            size * 0.48
        );
        mask.addColorStop(0, "rgba(0, 0, 0, 1)");
        mask.addColorStop(0.62, "rgba(0, 0, 0, 0.45)");
        mask.addColorStop(1, "rgba(0, 0, 0, 0)");
        ctx.fillStyle = mask;
        ctx.fillRect(0, 0, size, size);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
}

/**
 * Renders crisp high-DPI brushed-label typography directly onto each 3D drawer faceplate.
 */
export function createDrawerNameplateTexture(
    drawer: CabinetDrawerConfig,
    isDark: boolean,
    isActive: boolean
): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 560;
    canvas.height = 112;
    const ctx = canvas.getContext("2d");

    if (ctx) {
        ctx.fillStyle = isDark
            ? isActive
                ? "#1b1d24"
                : "#121318"
            : isActive
              ? "#ffffff"
              : "#f4f2ec";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Left status accent stripe
        ctx.fillStyle = drawer.ledColor;
        ctx.fillRect(0, 0, 10, canvas.height);

        // Index code badge
        ctx.fillStyle = isDark ? "#71717a" : "#78716c";
        ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(`${drawer.indexCode} //`, 28, 44);

        // Primary drawer title
        ctx.fillStyle = isDark ? "#f4f4f5" : "#141619";
        ctx.font = '700 34px "Space Grotesk", system-ui, sans-serif';
        ctx.fillText(drawer.shortTitle, 114, 48);

        // Live snippet count or status subtitle
        const countLabel =
            typeof drawer.count === "number"
                ? `${drawer.count} SNIPPET TERINDEKS`
                : drawer.label.toUpperCase();
        ctx.fillStyle = isActive
            ? drawer.ledColor
            : isDark
              ? "#a1a1aa"
              : "#57534e";
        ctx.font = '500 20px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(countLabel, 28, 88);

        // Subtle inner border hairline
        ctx.strokeStyle = isActive
            ? drawer.ledColor
            : isDark
              ? "rgba(255, 255, 255, 0.14)"
              : "rgba(20, 22, 25, 0.14)";
        ctx.lineWidth = 3;
        ctx.strokeRect(1.5, 1.5, canvas.width - 3, canvas.height - 3);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
}

/**
 * Procedural beveled fallback mirroring the GLB node hierarchy when network fetch fails.
 */
export function buildProceduralCabinetFallback(
    drawers: readonly CabinetDrawerConfig[],
    isDark: boolean
): THREE.Group {
    const root = new THREE.Group();
    root.name = "procedural_kodelaci_cabinet";

    const frameMaterial = new THREE.MeshStandardMaterial({
        name: "CabinetFrameMat",
        color: isDark ? 0x1a1c22 : 0xd6d3cb,
        roughness: 0.34,
        metalness: 0.72,
    });

    const trimMaterial = new THREE.MeshStandardMaterial({
        name: "CabinetTrimMat",
        color: isDark ? 0x353944 : 0xa8a29e,
        roughness: 0.24,
        metalness: 0.86,
    });

    const railMaterial = new THREE.MeshStandardMaterial({
        name: "CabinetRailMat",
        color: 0xa1a1aa,
        roughness: 0.18,
        metalness: 0.92,
    });

    const cardMaterial = new THREE.MeshStandardMaterial({
        name: "CodeSheetMat",
        color: 0xf4f2eb,
        roughness: 0.62,
        metalness: 0.06,
    });

    const width = 2.46;
    const height = 2.38;
    const depth = 1.78;
    const wall = 0.11;

    const frameGroup = new THREE.Group();
    frameGroup.name = "cabinet_frame";

    const sideGeo = new RoundedBoxGeometry(wall, height, depth, 3, 0.025);
    const leftWall = new THREE.Mesh(sideGeo, frameMaterial);
    leftWall.position.set(-width / 2 + wall / 2, 0, 0);
    frameGroup.add(leftWall);

    const rightWall = new THREE.Mesh(sideGeo, frameMaterial);
    rightWall.position.set(width / 2 - wall / 2, 0, 0);
    frameGroup.add(rightWall);

    const backWall = new THREE.Mesh(
        new RoundedBoxGeometry(width, height, wall, 3, 0.025),
        frameMaterial
    );
    backWall.position.set(0, 0, -depth / 2 + wall / 2);
    frameGroup.add(backWall);

    const topCap = new THREE.Mesh(
        new RoundedBoxGeometry(width + 0.06, wall * 1.25, depth + 0.06, 3, 0.03),
        trimMaterial
    );
    topCap.position.set(0, height / 2 - wall / 2, 0.01);
    frameGroup.add(topCap);

    const bottomBase = new THREE.Mesh(
        new RoundedBoxGeometry(width + 0.05, wall * 1.2, depth + 0.05, 3, 0.03),
        trimMaterial
    );
    bottomBase.position.set(0, -height / 2 + wall / 2, 0.01);
    frameGroup.add(bottomBase);

    for (const dividerY of [0.35, -0.35]) {
        const divider = new THREE.Mesh(
            new THREE.BoxGeometry(width - wall * 1.9, 0.042, depth - wall * 1.15),
            trimMaterial
        );
        divider.position.set(0, dividerY, 0.02);
        frameGroup.add(divider);
    }

    root.add(frameGroup);

    CABINET_DRAWER_SLOTS.forEach((slot) => {
        const cfg = drawers.find((d) => d.nodeName === slot.nodeName);
        const ledColor = cfg
            ? new THREE.Color(cfg.ledColor)
            : new THREE.Color(slot.defaultLed);

        const drawerGroup = new THREE.Group();
        drawerGroup.name = slot.nodeName;
        drawerGroup.position.set(0, slot.y, 0);

        const bodyMat = new THREE.MeshStandardMaterial({
            name: `${slot.nodeName}_BodyMat`,
            color: isDark ? 0x22252e : 0xe7e5df,
            roughness: 0.36,
            metalness: 0.64,
        });

        const ledMat = new THREE.MeshStandardMaterial({
            name: `${slot.nodeName}_LedMat`,
            color: ledColor,
            emissive: ledColor,
            emissiveIntensity: isDark ? 1.2 : 0.75,
            roughness: 0.18,
            metalness: 0.2,
        });

        const labelMat = new THREE.MeshStandardMaterial({
            name: `${slot.nodeName}_LabelMat`,
            color: 0xf4f4f5,
            roughness: 0.22,
            metalness: 0.12,
        });

        const innerWidth = width - wall * 2.55;
        const drawerHeight = 0.6;
        const drawerDepth = depth - wall * 1.45;

        const tray = new THREE.Mesh(
            new THREE.BoxGeometry(innerWidth, 0.04, drawerDepth),
            bodyMat
        );
        tray.position.set(0, -drawerHeight / 2 + 0.045, 0.01);
        drawerGroup.add(tray);

        const frontFace = new THREE.Mesh(
            new RoundedBoxGeometry(innerWidth + 0.08, drawerHeight, 0.095, 3, 0.024),
            bodyMat
        );
        frontFace.position.set(0, 0, depth / 2 - 0.025);
        drawerGroup.add(frontFace);

        const labelPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.22), labelMat);
        labelPlate.name = `${slot.nodeName}_label_plate`;
        labelPlate.position.set(-0.34, 0.07, depth / 2 + 0.034);
        drawerGroup.add(labelPlate);

        const ledStrip = new THREE.Mesh(
            new RoundedBoxGeometry(0.4, 0.026, 0.026, 2, 0.01),
            ledMat
        );
        ledStrip.position.set(0.68, 0.14, depth / 2 + 0.028);
        drawerGroup.add(ledStrip);

        const handleBar = new THREE.Mesh(
            new RoundedBoxGeometry(0.86, 0.048, 0.048, 2, 0.016),
            railMaterial
        );
        handleBar.position.set(0.16, -0.14, depth / 2 + 0.085);
        drawerGroup.add(handleBar);

        const cardsGroup = new THREE.Group();
        cardsGroup.name = `${slot.nodeName}_cards`;
        cardsGroup.position.set(0, -0.02, 0.02);
        for (let c = 0; c < 4; c++) {
            const sheet = new THREE.Mesh(
                new RoundedBoxGeometry(innerWidth - 0.24, 0.34, 0.022, 2, 0.006),
                cardMaterial
            );
            sheet.position.set(0, -0.02 + c * 0.012, -0.04 + c * 0.2);
            cardsGroup.add(sheet);
        }
        drawerGroup.add(cardsGroup);

        root.add(drawerGroup);
    });

    return root;
}

/**
 * Updates cabinet PBR materials, shadow flags, and dynamic nameplate textures on theme/data change.
 */
export function syncCabinetMaterialsWithTheme(
    cabinetRoot: THREE.Object3D,
    drawers: readonly CabinetDrawerConfig[],
    activeDrawerId: string | null,
    isDark: boolean
) {
    cabinetRoot.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        obj.castShadow = true;
        obj.receiveShadow = true;

        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

        for (const mat of mats) {
            if (!(mat instanceof THREE.MeshStandardMaterial)) continue;

            if (mat.name === "CabinetFrameMat") {
                mat.color.setHex(isDark ? 0x181a20 : 0xd8d5cd);
                mat.metalness = isDark ? 0.72 : 0.42;
                mat.roughness = isDark ? 0.34 : 0.36;
            } else if (mat.name === "CabinetTrimMat") {
                mat.color.setHex(isDark ? 0x2f333e : 0xb5b0a6);
                mat.metalness = isDark ? 0.84 : 0.56;
                mat.roughness = 0.24;
            } else if (mat.name === "CabinetRailMat") {
                mat.color.setHex(isDark ? 0xa1a1aa : 0x78716c);
                mat.metalness = 0.92;
                mat.roughness = 0.16;
            } else if (mat.name === "CabinetCavityMat") {
                mat.color.setHex(isDark ? 0x0b0c10 : 0x3b3833);
                mat.metalness = 0.28;
                mat.roughness = 0.72;
            } else if (mat.name.endsWith("_BodyMat")) {
                mat.color.setHex(isDark ? 0x20232c : 0xeae7e0);
                mat.metalness = isDark ? 0.64 : 0.34;
                mat.roughness = isDark ? 0.35 : 0.34;
            } else if (mat.name.endsWith("_LedMat")) {
                const ownerNode = findDrawerNodeName(obj);
                const cfg = drawers.find((d) => d.nodeName === ownerNode);
                if (cfg) {
                    const isActive = cfg.id === activeDrawerId;
                    mat.color.set(cfg.ledColor);
                    mat.emissive.set(cfg.ledColor);
                    mat.emissiveIntensity = isActive
                        ? isDark
                            ? 2.0
                            : 1.35
                        : isDark
                          ? 0.95
                          : 0.55;
                }
            } else if (mat.name.endsWith("_LabelMat")) {
                const ownerNode = findDrawerNodeName(obj);
                const cfg = drawers.find((d) => d.nodeName === ownerNode);
                if (cfg) {
                    const previousMap = mat.map;
                    mat.map = createDrawerNameplateTexture(
                        cfg,
                        isDark,
                        cfg.id === activeDrawerId
                    );
                    mat.color.setHex(0xffffff);
                    mat.roughness = 0.22;
                    mat.metalness = 0.08;
                    mat.needsUpdate = true;
                    if (previousMap) {
                        previousMap.dispose();
                    }
                }
            }
        }
    });
}
