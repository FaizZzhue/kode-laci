import * as THREE from "three";
import type { CabinetDrawerConfig, CabinetDrawerNodeName } from "@/types/reactbits";

export function findDrawerNodeName(object: THREE.Object3D | null): CabinetDrawerNodeName | null {
    let current: THREE.Object3D | null = object;
    while (current) {
        if (current.name === "drawer_ts" || current.name === "drawer_sql" || current.name === "drawer_py") {
            return current.name;
        }
        current = current.parent;
    }
    return null;
}

export function findDrawerCardsNodeName(object: THREE.Object3D | null): CabinetDrawerNodeName | null {
    let current: THREE.Object3D | null = object;
    while (current) {
        if (current.name === "drawer_ts_cards") return "drawer_ts";
        if (current.name === "drawer_sql_cards") return "drawer_sql";
        if (current.name === "drawer_py_cards") return "drawer_py";
        current = current.parent;
    }
    return null;
}

export function createDrawerNameplateTexture(drawer: CabinetDrawerConfig, isDark: boolean, isActive: boolean): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 560;
    canvas.height = 112;
    const ctx = canvas.getContext("2d");

    if (ctx) {
        ctx.fillStyle = isDark ? (isActive ? "#1b1d24" : "#121318") : isActive ? "#ffffff" : "#f4f2ec";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = drawer.ledColor;
        ctx.fillRect(0, 0, 10, canvas.height);

        ctx.fillStyle = isDark ? "#71717a" : "#78716c";
        ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(`${drawer.indexCode} //`, 28, 44);

        ctx.fillStyle = isDark ? "#f4f4f5" : "#141619";
        ctx.font = '700 34px "Space Grotesk", system-ui, sans-serif';
        ctx.fillText(drawer.shortTitle, 114, 48);

        const countLabel = typeof drawer.count === "number" ? `${drawer.count} SNIPPET TERINDEKS` : drawer.label.toUpperCase();
        ctx.fillStyle = isActive ? drawer.ledColor : isDark ? "#a1a1aa" : "#57534e";
        ctx.font = '500 20px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(countLabel, 28, 88);

        ctx.strokeStyle = isActive ? drawer.ledColor : isDark ? "rgba(255, 255, 255, 0.14)" : "rgba(20, 22, 25, 0.14)";
        ctx.lineWidth = 3;
        ctx.strokeRect(1.5, 1.5, canvas.width - 3, canvas.height - 3);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
}

export function syncCabinetMaterialsWithTheme(
    cabinetRoot: THREE.Object3D, drawers: readonly CabinetDrawerConfig[], activeDrawerId: string | null, isDark: boolean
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
                const cfg = drawers.find((d) => d.nodeName === findDrawerNodeName(obj));
                if (cfg) {
                    const isActive = cfg.id === activeDrawerId;
                    mat.color.set(cfg.ledColor);
                    mat.emissive.set(cfg.ledColor);
                    mat.emissiveIntensity = isActive ? (isDark ? 2.0 : 1.35) : isDark ? 0.95 : 0.55;
                }
            } else if (mat.name.endsWith("_LabelMat")) {
                const cfg = drawers.find((d) => d.nodeName === findDrawerNodeName(obj));
                if (cfg) {
                    const prev = mat.map;
                    mat.map = createDrawerNameplateTexture(cfg, isDark, cfg.id === activeDrawerId);
                    mat.color.setHex(0xffffff);
                    mat.roughness = 0.22;
                    mat.metalness = 0.08;
                    mat.needsUpdate = true;
                    if (prev) prev.dispose();
                }
            }
        }
    });
}
