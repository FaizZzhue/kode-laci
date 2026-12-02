import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { CartridgeArtifactMeta } from "@/types/reactbits";

export function createCartridgeLabelTexture(meta: CartridgeArtifactMeta, isDark: boolean): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 384;
    const ctx = canvas.getContext("2d");

    if (ctx) {
        const accent = meta.isPublic ? "#10b981" : "#f59e0b";
        ctx.fillStyle = isDark ? "#13151b" : "#f8f7f2";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = accent;
        ctx.fillRect(0, 0, canvas.width, 12);

        ctx.fillStyle = isDark ? "#a1a1aa" : "#57534e";
        ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(meta.language.toUpperCase(), 32, 62);

        ctx.fillStyle = accent;
        const statusText = meta.isPublic ? "● PUBLIC" : "● PRIVATE";
        ctx.fillText(statusText, canvas.width - ctx.measureText(statusText).width - 32, 62);

        ctx.fillStyle = isDark ? "rgba(255,255,255,0.12)" : "rgba(20,22,25,0.12)";
        ctx.fillRect(32, 82, canvas.width - 64, 2);

        ctx.fillStyle = isDark ? "#f4f4f5" : "#121316";
        ctx.font = '700 38px "Space Grotesk", system-ui, sans-serif';
        const words = (meta.title.trim() || "Untitled Snippet").slice(0, 44).split(/\s+/);
        let line1 = "";
        let line2 = "";
        for (const word of words) {
            if (!line2 && (line1 + " " + word).trim().length <= 22) line1 = (line1 + " " + word).trim();
            else line2 = (line2 + " " + word).trim();
        }
        ctx.fillText(line1, 32, 148);
        if (line2) ctx.fillText(line2.length > 22 ? `${line2.slice(0, 21)}…` : line2, 32, 198);

        [220, 340, 270].forEach((bw, idx) => {
            ctx.fillStyle = idx === 0 ? accent : isDark ? "rgba(255,255,255,0.16)" : "rgba(20,22,25,0.15)";
            ctx.fillRect(32, 236 + idx * 18, bw, 6);
        });

        ctx.fillStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(20,22,25,0.06)";
        ctx.fillRect(0, canvas.height - 68, canvas.width, 68);

        ctx.fillStyle = isDark ? "#e4e4e7" : "#1c1e24";
        ctx.font = '500 21px "JetBrains Mono", ui-monospace, monospace';
        const slugStr = meta.slugLabel.length > 34 ? `${meta.slugLabel.slice(0, 33)}…` : meta.slugLabel;
        ctx.fillText(slugStr, 32, canvas.height - 26);

        if (meta.subtitle) {
            ctx.fillStyle = isDark ? "#a1a1aa" : "#57534e";
            ctx.fillText(meta.subtitle, canvas.width - ctx.measureText(meta.subtitle).width - 32, canvas.height - 26);
        }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
}

export function buildCodeCartridge(meta: CartridgeArtifactMeta, isDark: boolean): THREE.Group {
    const root = new THREE.Group();
    root.name = "code_cartridge";

    const bodyMat = new THREE.MeshStandardMaterial({
        name: "ArtifactBodyMat", color: isDark ? 0x1c1f27 : 0xe3e0d7, roughness: 0.34, metalness: isDark ? 0.72 : 0.4,
    });
    const trimMat = new THREE.MeshStandardMaterial({
        name: "ArtifactTrimMat", color: isDark ? 0x323643 : 0xb3aea3, roughness: 0.24, metalness: isDark ? 0.86 : 0.58,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
        name: "ArtifactChromeMat", color: isDark ? 0xb4b8c2 : 0x78716c, roughness: 0.16, metalness: 0.94,
    });
    const cavityMat = new THREE.MeshStandardMaterial({
        name: "ArtifactCavityMat", color: isDark ? 0x0b0c10 : 0x3b3833, roughness: 0.7, metalness: 0.25,
    });
    const ledHex = meta.isPublic ? 0x10b981 : 0xf59e0b;
    const ledMat = new THREE.MeshStandardMaterial({
        name: "CartridgeLedMat", color: ledHex, emissive: ledHex, emissiveIntensity: isDark ? 1.5 : 0.95, roughness: 0.18, metalness: 0.2,
    });
    const labelMat = new THREE.MeshStandardMaterial({
        name: "CartridgeLabelMat", map: createCartridgeLabelTexture(meta, isDark), color: 0xffffff, roughness: 0.24, metalness: 0.08,
    });

    const chassis = new THREE.Mesh(new RoundedBoxGeometry(2.55, 1.66, 0.34, 3, 0.045), bodyMat);
    chassis.position.set(0, 0.04, 0);
    root.add(chassis);

    const ribGeo = new THREE.BoxGeometry(0.035, 0.14, 0.22);
    for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
            const rib = new THREE.Mesh(ribGeo, cavityMat);
            rib.position.set(side * 1.28, 0.44 - i * 0.22, 0);
            root.add(rib);
        }
    }

    const bezel = new THREE.Mesh(new RoundedBoxGeometry(2.14, 1.28, 0.04, 2, 0.015), cavityMat);
    bezel.position.set(0, 0.06, 0.165);
    root.add(bezel);

    const labelPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.2), labelMat);
    labelPlane.name = "cartridge_label_plate";
    labelPlane.position.set(0, 0.06, 0.187);
    root.add(labelPlane);

    const ledChannel = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.1), cavityMat);
    ledChannel.position.set(-0.46, 0.87, 0);
    root.add(ledChannel);

    const ledBar = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.036, 0.065, 1, 0.01), ledMat);
    ledBar.name = "cartridge_led";
    ledBar.position.set(-0.46, 0.88, 0);
    root.add(ledBar);

    // Rotates between Private Locked and Public Open states
    const latchPivot = new THREE.Group();
    latchPivot.name = "cartridge_latch";
    latchPivot.position.set(0.76, 0.86, 0);
    latchPivot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.07, 20), trimMat));
    const latchLever = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.06, 0.08, 2, 0.015), chromeMat);
    latchLever.position.set(0.14, 0.04, 0);
    latchPivot.add(latchLever);
    root.add(latchPivot);

    const pinBar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 0.16), cavityMat);
    pinBar.position.set(0, -0.82, 0);
    root.add(pinBar);

    const pinGeo = new THREE.BoxGeometry(0.055, 0.08, 0.18);
    for (let p = 0; p < 12; p++) {
        const pin = new THREE.Mesh(pinGeo, chromeMat);
        pin.position.set(-0.77 + p * 0.14, -0.83, 0);
        root.add(pin);
    }

    const backPlate = new THREE.Mesh(new RoundedBoxGeometry(2.1, 1.12, 0.04, 2, 0.015), trimMat);
    backPlate.position.set(0, 0.04, -0.17);
    root.add(backPlate);

    root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
        }
    });
    return root;
}

export function syncCartridgeWithState(root: THREE.Object3D, meta: CartridgeArtifactMeta, isDark: boolean) {
    const ledHex = meta.isPublic ? 0x10b981 : 0xf59e0b;
    root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
            if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
            if (mat.name === "ArtifactBodyMat") {
                mat.color.setHex(isDark ? 0x1c1f27 : 0xe3e0d7);
                mat.metalness = isDark ? 0.72 : 0.4;
            } else if (mat.name === "ArtifactTrimMat") {
                mat.color.setHex(isDark ? 0x323643 : 0xb3aea3);
                mat.metalness = isDark ? 0.86 : 0.58;
            } else if (mat.name === "ArtifactChromeMat") {
                mat.color.setHex(isDark ? 0xb4b8c2 : 0x78716c);
            } else if (mat.name === "CartridgeLedMat") {
                mat.color.setHex(ledHex);
                mat.emissive.setHex(ledHex);
                mat.emissiveIntensity = isDark ? 1.55 : 0.95;
            } else if (mat.name === "CartridgeLabelMat") {
                const prev = mat.map;
                mat.map = createCartridgeLabelTexture(meta, isDark);
                mat.needsUpdate = true;
                if (prev) prev.dispose();
            }
        }
    });
}
