import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SYSTEM_ANATOMY_MODULES } from "@/constants/reactbits";
import type { AnatomyModuleId } from "@/types/reactbits";

function createAnatomyLayerTexture(
    indexCode: string, shortLabel: string, endpoint: string, ledColor: string, isDark: boolean, isActive: boolean
): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 560;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");

    if (ctx) {
        ctx.fillStyle = isDark ? (isActive ? "#1b1e27" : "#12141a") : isActive ? "#ffffff" : "#f3f1ea";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = ledColor;
        ctx.fillRect(0, 0, 12, canvas.height);

        ctx.fillStyle = isDark ? "#71717a" : "#78716c";
        ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(`${indexCode} //`, 30, 48);

        ctx.fillStyle = isDark ? "#f4f4f5" : "#121316";
        ctx.font = '700 32px "Space Grotesk", system-ui, sans-serif';
        ctx.fillText(shortLabel, 114, 52);

        ctx.fillStyle = isActive ? ledColor : isDark ? "#a1a1aa" : "#57534e";
        ctx.font = '500 20px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(endpoint, 30, 96);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
}

export function buildSystemAnatomy(activeModuleId: AnatomyModuleId, isDark: boolean): THREE.Group {
    const root = new THREE.Group();
    root.name = "system_anatomy";

    const chromeMat = new THREE.MeshStandardMaterial({
        name: "ArtifactChromeMat", color: isDark ? 0xb4b8c2 : 0x78716c, roughness: 0.16, metalness: 0.94,
    });
    const cavityMat = new THREE.MeshStandardMaterial({
        name: "ArtifactCavityMat", color: isDark ? 0x0b0c10 : 0x35332f, roughness: 0.7, metalness: 0.25,
    });

    const rodGeo = new THREE.CylinderGeometry(0.032, 0.032, 2.35, 14);
    for (const [rx, rz] of [[-1.08, 0.66], [1.08, 0.66], [-1.08, -0.66], [1.08, -0.66]]) {
        const rod = new THREE.Mesh(rodGeo, chromeMat);
        rod.position.set(rx, 0.04, rz);
        root.add(rod);
    }

    const baseYs = [0.76, 0.04, -0.68];
    SYSTEM_ANATOMY_MODULES.forEach((mod, idx) => {
        const layerGroup = new THREE.Group();
        layerGroup.name = `anatomy_${mod.id}`;
        layerGroup.position.set(0, baseYs[idx], 0);
        layerGroup.userData.baseY = baseYs[idx];
        layerGroup.userData.moduleId = mod.id;

        const isActive = mod.id === activeModuleId;
        const bodyMat = new THREE.MeshStandardMaterial({
            name: `AnatomyBody_${mod.id}`, color: isDark ? 0x1c1f28 : 0xe4e1d8, roughness: 0.34, metalness: isDark ? 0.7 : 0.38,
        });
        const ledColor = new THREE.Color(mod.ledColor);
        const ledMat = new THREE.MeshStandardMaterial({
            name: `AnatomyLed_${mod.id}`, color: ledColor, emissive: ledColor,
            emissiveIntensity: isActive ? (isDark ? 1.9 : 1.25) : isDark ? 0.65 : 0.4, roughness: 0.18, metalness: 0.2,
        });
        const labelMat = new THREE.MeshStandardMaterial({
            name: `AnatomyLabel_${mod.id}`,
            map: createAnatomyLayerTexture(mod.indexCode, mod.shortLabel, mod.endpoint, mod.ledColor, isDark, isActive),
            color: 0xffffff, roughness: 0.24, metalness: 0.08,
        });

        layerGroup.add(new THREE.Mesh(new RoundedBoxGeometry(2.44, 0.38, 1.56, 2, 0.032), bodyMat));
        const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.28, 0.03), cavityMat);
        bezel.position.set(-0.24, 0, 0.778);
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.24), labelMat);
        plate.position.set(-0.24, 0, 0.796);
        const ledBar = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.045, 0.035, 1, 0.01), ledMat);
        ledBar.position.set(0.84, 0, 0.785);
        layerGroup.add(bezel, plate, ledBar);

        const finGeo = new THREE.BoxGeometry(1.75, 0.035, 0.06);
        for (let f = 0; f < 5; f++) {
            const fin = new THREE.Mesh(finGeo, cavityMat);
            fin.position.set(0, 0.2, -0.42 + f * 0.21);
            layerGroup.add(fin);
        }
        root.add(layerGroup);
    });

    root.traverse((obj) => { if (obj instanceof THREE.Mesh) { obj.castShadow = true; obj.receiveShadow = true; } });
    return root;
}

export function findAnatomyModuleId(object: THREE.Object3D | null): AnatomyModuleId | null {
    let current: THREE.Object3D | null = object;
    while (current) {
        if (current.name === "anatomy_fts") return "fts";
        if (current.name === "anatomy_vault") return "vault";
        if (current.name === "anatomy_fork") return "fork";
        current = current.parent;
    }
    return null;
}

export function syncSystemAnatomyWithState(root: THREE.Object3D, activeModuleId: AnatomyModuleId, isDark: boolean) {
    root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
            if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
            if (mat.name.startsWith("AnatomyBody_")) {
                mat.color.setHex(isDark ? 0x1c1f28 : 0xe4e1d8);
                mat.metalness = isDark ? 0.7 : 0.38;
            } else if (mat.name.startsWith("AnatomyLed_")) {
                const isActive = mat.name.replace("AnatomyLed_", "") === activeModuleId;
                mat.emissiveIntensity = isActive ? (isDark ? 1.9 : 1.25) : isDark ? 0.65 : 0.4;
            } else if (mat.name.startsWith("AnatomyLabel_")) {
                const modId = mat.name.replace("AnatomyLabel_", "") as AnatomyModuleId;
                const cfg = SYSTEM_ANATOMY_MODULES.find((item) => item.id === modId);
                if (cfg) {
                    const prev = mat.map;
                    mat.map = createAnatomyLayerTexture(cfg.indexCode, cfg.shortLabel, cfg.endpoint, cfg.ledColor, isDark, cfg.id === activeModuleId);
                    mat.needsUpdate = true;
                    if (prev) prev.dispose();
                }
            }
        }
    });
}
