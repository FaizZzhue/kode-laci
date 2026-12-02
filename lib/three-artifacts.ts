import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SYSTEM_ANATOMY_MODULES } from "@/constants/reactbits";
import type {
    AnatomyModuleId,
    CartridgeArtifactMeta,
    VaultLockMode,
} from "@/types/reactbits";

/**
 * Generates an etched industrial faceplate texture for a 3D Code Cartridge.
 */
export function createCartridgeLabelTexture(
    meta: CartridgeArtifactMeta,
    isDark: boolean
): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 384;
    const ctx = canvas.getContext("2d");

    if (ctx) {
        const accent = meta.isPublic ? "#10b981" : "#f59e0b";

        ctx.fillStyle = isDark ? "#13151b" : "#f8f7f2";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Top anodized status bar
        ctx.fillStyle = accent;
        ctx.fillRect(0, 0, canvas.width, 12);

        // Top metadata row: language & visibility status
        ctx.fillStyle = isDark ? "#a1a1aa" : "#57534e";
        ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
        ctx.fillText(meta.language.toUpperCase(), 32, 62);

        ctx.fillStyle = accent;
        const statusText = meta.isPublic ? "● PUBLIC" : "● PRIVATE VAULT";
        const statusWidth = ctx.measureText(statusText).width;
        ctx.fillText(statusText, canvas.width - statusWidth - 32, 62);

        // Hairline divider
        ctx.fillStyle = isDark ? "rgba(255,255,255,0.12)" : "rgba(20,22,25,0.12)";
        ctx.fillRect(32, 82, canvas.width - 64, 2);

        // Primary snippet title (truncated gracefully across up to 2 lines)
        ctx.fillStyle = isDark ? "#f4f4f5" : "#121316";
        ctx.font = '700 38px "Space Grotesk", system-ui, sans-serif';
        const cleanTitle = (meta.title.trim() || "Untitled Snippet").slice(0, 44);
        const words = cleanTitle.split(/\s+/);
        let line1 = "";
        let line2 = "";
        for (const word of words) {
            if (!line2 && (line1 + " " + word).trim().length <= 22) {
                line1 = (line1 + " " + word).trim();
            } else {
                line2 = (line2 + " " + word).trim();
            }
        }
        ctx.fillText(line1, 32, 148);
        if (line2) {
            ctx.fillText(
                line2.length > 22 ? `${line2.slice(0, 21)}…` : line2,
                32,
                198
            );
        }

        // Tactile decorative syntax slot bars
        const barY = 236;
        const barWidths = [220, 340, 270];
        barWidths.forEach((bw, idx) => {
            ctx.fillStyle =
                idx === 0
                    ? accent
                    : isDark
                      ? "rgba(255,255,255,0.16)"
                      : "rgba(20,22,25,0.15)";
            ctx.fillRect(32, barY + idx * 18, bw, 6);
        });

        // Bottom route / author strip
        ctx.fillStyle = isDark ? "rgba(255,255,255,0.08)" : "rgba(20,22,25,0.06)";
        ctx.fillRect(0, canvas.height - 68, canvas.width, 68);

        ctx.fillStyle = isDark ? "#e4e4e7" : "#1c1e24";
        ctx.font = '500 21px "JetBrains Mono", ui-monospace, monospace';
        const slugStr =
            meta.slugLabel.length > 34
                ? `${meta.slugLabel.slice(0, 33)}…`
                : meta.slugLabel;
        ctx.fillText(slugStr, 32, canvas.height - 26);

        if (meta.subtitle) {
            ctx.fillStyle = isDark ? "#a1a1aa" : "#57534e";
            const subWidth = ctx.measureText(meta.subtitle).width;
            ctx.fillText(meta.subtitle, canvas.width - subWidth - 32, canvas.height - 26);
        }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;
    return texture;
}

/**
 * Generates an etched label texture for a single System Anatomy hardware layer.
 */
export function createAnatomyLayerTexture(
    indexCode: string,
    shortLabel: string,
    endpoint: string,
    ledColor: string,
    isDark: boolean,
    isActive: boolean
): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 560;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");

    if (ctx) {
        ctx.fillStyle = isDark
            ? isActive
                ? "#1b1e27"
                : "#12141a"
            : isActive
              ? "#ffffff"
              : "#f3f1ea";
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

/**
 * Builds the precision-milled 3D Code Cartridge used on /s/[slug] and snippet composer pages.
 */
export function buildCodeCartridge(
    meta: CartridgeArtifactMeta,
    isDark: boolean
): THREE.Group {
    const root = new THREE.Group();
    root.name = "code_cartridge";

    const bodyMat = new THREE.MeshStandardMaterial({
        name: "ArtifactBodyMat",
        color: isDark ? 0x1c1f27 : 0xe3e0d7,
        roughness: 0.34,
        metalness: isDark ? 0.72 : 0.4,
    });

    const trimMat = new THREE.MeshStandardMaterial({
        name: "ArtifactTrimMat",
        color: isDark ? 0x323643 : 0xb3aea3,
        roughness: 0.24,
        metalness: isDark ? 0.86 : 0.58,
    });

    const chromeMat = new THREE.MeshStandardMaterial({
        name: "ArtifactChromeMat",
        color: isDark ? 0xb4b8c2 : 0x78716c,
        roughness: 0.16,
        metalness: 0.94,
    });

    const cavityMat = new THREE.MeshStandardMaterial({
        name: "ArtifactCavityMat",
        color: isDark ? 0x0b0c10 : 0x3b3833,
        roughness: 0.7,
        metalness: 0.25,
    });

    const ledColorHex = meta.isPublic ? 0x10b981 : 0xf59e0b;
    const ledMat = new THREE.MeshStandardMaterial({
        name: "CartridgeLedMat",
        color: ledColorHex,
        emissive: ledColorHex,
        emissiveIntensity: isDark ? 1.5 : 0.95,
        roughness: 0.18,
        metalness: 0.2,
    });

    const labelMat = new THREE.MeshStandardMaterial({
        name: "CartridgeLabelMat",
        map: createCartridgeLabelTexture(meta, isDark),
        color: 0xffffff,
        roughness: 0.24,
        metalness: 0.08,
    });

    // Main beveled anodized aluminum cartridge slab
    const chassis = new THREE.Mesh(
        new RoundedBoxGeometry(2.55, 1.66, 0.34, 3, 0.045),
        bodyMat
    );
    chassis.position.set(0, 0.04, 0);
    root.add(chassis);

    // Side structural grip ribs
    const ribGeo = new THREE.BoxGeometry(0.035, 0.14, 0.22);
    for (const side of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
            const rib = new THREE.Mesh(ribGeo, cavityMat);
            rib.position.set(side * 1.28, 0.44 - i * 0.22, 0);
            root.add(rib);
        }
    }

    // Front etched faceplate bezel & high-DPI label plane
    const bezel = new THREE.Mesh(
        new RoundedBoxGeometry(2.14, 1.28, 0.04, 2, 0.015),
        cavityMat
    );
    bezel.position.set(0, 0.06, 0.165);
    root.add(bezel);

    const labelPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.2), labelMat);
    labelPlane.name = "cartridge_label_plate";
    labelPlane.position.set(0, 0.06, 0.187);
    root.add(labelPlane);

    // Top edge recessed LED status channel
    const ledChannel = new THREE.Mesh(
        new THREE.BoxGeometry(0.92, 0.045, 0.1),
        cavityMat
    );
    ledChannel.position.set(-0.46, 0.87, 0);
    root.add(ledChannel);

    const ledBar = new THREE.Mesh(
        new RoundedBoxGeometry(0.84, 0.036, 0.065, 1, 0.01),
        ledMat
    );
    ledBar.name = "cartridge_led";
    ledBar.position.set(-0.46, 0.88, 0);
    root.add(ledBar);

    // Mechanical security latch on top-right (rotates between Private Locked & Public Open)
    const latchPivot = new THREE.Group();
    latchPivot.name = "cartridge_latch";
    latchPivot.position.set(0.76, 0.86, 0);

    const latchBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.12, 0.07, 20),
        trimMat
    );
    latchPivot.add(latchBase);

    const latchLever = new THREE.Mesh(
        new RoundedBoxGeometry(0.42, 0.06, 0.08, 2, 0.015),
        chromeMat
    );
    latchLever.position.set(0.14, 0.04, 0);
    latchPivot.add(latchLever);
    root.add(latchPivot);

    // Bottom edge machined connector pins
    const pinBar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 0.16), cavityMat);
    pinBar.position.set(0, -0.82, 0);
    root.add(pinBar);

    const pinGeo = new THREE.BoxGeometry(0.055, 0.08, 0.18);
    for (let p = 0; p < 12; p++) {
        const pin = new THREE.Mesh(pinGeo, chromeMat);
        pin.position.set(-0.77 + p * 0.14, -0.83, 0);
        root.add(pin);
    }

    // Back spine plate so rotating 180deg reveals industrial hardware detail
    const backPlate = new THREE.Mesh(
        new RoundedBoxGeometry(2.1, 1.12, 0.04, 2, 0.015),
        trimMat
    );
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

/**
 * Updates the live 3D Code Cartridge label, LED, and theme materials in place.
 */
export function syncCartridgeWithState(
    root: THREE.Object3D,
    meta: CartridgeArtifactMeta,
    isDark: boolean
) {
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

/**
 * Builds the machined concentric 3D Vault Security Cylinder for /login and /register.
 */
export function buildVaultLock(mode: VaultLockMode, isDark: boolean): THREE.Group {
    const root = new THREE.Group();
    root.name = "vault_lock";

    const bodyMat = new THREE.MeshStandardMaterial({
        name: "ArtifactBodyMat",
        color: isDark ? 0x191c24 : 0xdedbd2,
        roughness: 0.34,
        metalness: isDark ? 0.74 : 0.42,
    });

    const trimMat = new THREE.MeshStandardMaterial({
        name: "ArtifactTrimMat",
        color: isDark ? 0x313542 : 0xb2ada2,
        roughness: 0.24,
        metalness: isDark ? 0.86 : 0.56,
    });

    const chromeMat = new THREE.MeshStandardMaterial({
        name: "ArtifactChromeMat",
        color: isDark ? 0xb4b8c2 : 0x78716c,
        roughness: 0.15,
        metalness: 0.94,
    });

    const cavityMat = new THREE.MeshStandardMaterial({
        name: "ArtifactCavityMat",
        color: isDark ? 0x0b0c10 : 0x35332f,
        roughness: 0.72,
        metalness: 0.22,
    });

    const accentHex = mode === "register" ? 0x10b981 : isDark ? 0xf59e0b : 0xd94e1f;
    const ledMat = new THREE.MeshStandardMaterial({
        name: "VaultLedMat",
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: isDark ? 1.5 : 0.95,
        roughness: 0.18,
        metalness: 0.2,
    });

    // Heavy beveled housing block
    const housing = new THREE.Mesh(
        new RoundedBoxGeometry(2.15, 2.15, 0.56, 3, 0.1),
        bodyMat
    );
    root.add(housing);

    // 4 machined corner hex bolts
    const boltGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.06, 6);
    for (const [bx, by] of [
        [-0.82, 0.82],
        [0.82, 0.82],
        [-0.82, -0.82],
        [0.82, -0.82],
    ]) {
        const bolt = new THREE.Mesh(boltGeo, chromeMat);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(bx, by, 0.285);
        root.add(bolt);
    }

    // Recessed circular dial cavity
    const dialRecess = new THREE.Mesh(
        new THREE.CylinderGeometry(0.84, 0.84, 0.08, 36),
        cavityMat
    );
    dialRecess.rotation.x = Math.PI / 2;
    dialRecess.position.set(0, 0, 0.26);
    root.add(dialRecess);

    // Outer rotating calibrated dial ring
    const outerRingGroup = new THREE.Group();
    outerRingGroup.name = "vault_ring_outer";
    outerRingGroup.position.set(0, 0, 0.34);

    const outerTorus = new THREE.Mesh(
        new THREE.TorusGeometry(0.72, 0.085, 16, 48),
        trimMat
    );
    outerRingGroup.add(outerTorus);

    const notchGeo = new THREE.BoxGeometry(0.04, 0.11, 0.05);
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const notch = new THREE.Mesh(notchGeo, i % 3 === 0 ? ledMat : chromeMat);
        notch.position.set(Math.cos(angle) * 0.72, Math.sin(angle) * 0.72, 0.065);
        notch.rotation.z = angle + Math.PI / 2;
        outerRingGroup.add(notch);
    }
    root.add(outerRingGroup);

    // Inner counter-rotating precision ring
    const innerRingGroup = new THREE.Group();
    innerRingGroup.name = "vault_ring_inner";
    innerRingGroup.position.set(0, 0, 0.42);

    const innerTorus = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.06, 14, 40),
        chromeMat
    );
    innerRingGroup.add(innerTorus);

    const pinGeo = new THREE.BoxGeometry(0.14, 0.045, 0.08);
    for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        const lug = new THREE.Mesh(pinGeo, trimMat);
        lug.position.set(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0.03);
        lug.rotation.z = a;
        innerRingGroup.add(lug);
    }
    root.add(innerRingGroup);

    // Glowing optical core ring & central machined cylinder
    const ledRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.028, 12, 36),
        ledMat
    );
    ledRing.position.set(0, 0, 0.46);
    root.add(ledRing);

    const coreCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.2, 0.14, 24),
        bodyMat
    );
    coreCap.rotation.x = Math.PI / 2;
    coreCap.position.set(0, 0, 0.44);
    root.add(coreCap);

    const keySlot = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.04), ledMat);
    keySlot.position.set(0, 0, 0.51);
    root.add(keySlot);

    root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
        }
    });

    return root;
}

export function syncVaultLockWithTheme(
    root: THREE.Object3D,
    mode: VaultLockMode,
    isDark: boolean
) {
    const accentHex = mode === "register" ? 0x10b981 : isDark ? 0xf59e0b : 0xd94e1f;

    root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
            if (!(mat instanceof THREE.MeshStandardMaterial)) continue;

            if (mat.name === "ArtifactBodyMat") {
                mat.color.setHex(isDark ? 0x191c24 : 0xdedbd2);
                mat.metalness = isDark ? 0.74 : 0.42;
            } else if (mat.name === "ArtifactTrimMat") {
                mat.color.setHex(isDark ? 0x313542 : 0xb2ada2);
                mat.metalness = isDark ? 0.86 : 0.56;
            } else if (mat.name === "VaultLedMat") {
                mat.color.setHex(accentHex);
                mat.emissive.setHex(accentHex);
                mat.emissiveIntensity = isDark ? 1.5 : 0.95;
            }
        }
    });
}

/**
 * Builds the 3-layer exploded modular architecture assembly for the landing System Anatomy section.
 */
export function buildSystemAnatomy(
    activeModuleId: AnatomyModuleId,
    isDark: boolean
): THREE.Group {
    const root = new THREE.Group();
    root.name = "system_anatomy";

    const chromeMat = new THREE.MeshStandardMaterial({
        name: "ArtifactChromeMat",
        color: isDark ? 0xb4b8c2 : 0x78716c,
        roughness: 0.16,
        metalness: 0.94,
    });

    const cavityMat = new THREE.MeshStandardMaterial({
        name: "ArtifactCavityMat",
        color: isDark ? 0x0b0c10 : 0x35332f,
        roughness: 0.7,
        metalness: 0.25,
    });

    // 4 vertical chrome structural alignment guide rods connecting the 3 stacked modules
    const rodGeo = new THREE.CylinderGeometry(0.032, 0.032, 2.35, 14);
    for (const [rx, rz] of [
        [-1.08, 0.66],
        [1.08, 0.66],
        [-1.08, -0.66],
        [1.08, -0.66],
    ]) {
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
            name: `AnatomyBody_${mod.id}`,
            color: isDark ? 0x1c1f28 : 0xe4e1d8,
            roughness: 0.34,
            metalness: isDark ? 0.7 : 0.38,
        });

        const ledColor = new THREE.Color(mod.ledColor);
        const ledMat = new THREE.MeshStandardMaterial({
            name: `AnatomyLed_${mod.id}`,
            color: ledColor,
            emissive: ledColor,
            emissiveIntensity: isActive ? (isDark ? 1.9 : 1.25) : isDark ? 0.65 : 0.4,
            roughness: 0.18,
            metalness: 0.2,
        });

        const labelMat = new THREE.MeshStandardMaterial({
            name: `AnatomyLabel_${mod.id}`,
            map: createAnatomyLayerTexture(
                mod.indexCode,
                mod.shortLabel,
                mod.endpoint,
                mod.ledColor,
                isDark,
                isActive
            ),
            color: 0xffffff,
            roughness: 0.24,
            metalness: 0.08,
        });

        const slab = new THREE.Mesh(
            new RoundedBoxGeometry(2.44, 0.38, 1.56, 2, 0.032),
            bodyMat
        );
        layerGroup.add(slab);

        // Front recessed nameplate
        const bezel = new THREE.Mesh(
            new THREE.BoxGeometry(1.52, 0.28, 0.03),
            cavityMat
        );
        bezel.position.set(-0.24, 0, 0.778);
        layerGroup.add(bezel);

        const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.24), labelMat);
        plate.position.set(-0.24, 0, 0.796);
        layerGroup.add(plate);

        // Front-right LED channel
        const ledBar = new THREE.Mesh(
            new RoundedBoxGeometry(0.46, 0.045, 0.035, 1, 0.01),
            ledMat
        );
        ledBar.position.set(0.84, 0, 0.785);
        layerGroup.add(ledBar);

        // Subtle machined heatsink fins on top surface of each module
        const finGeo = new THREE.BoxGeometry(1.75, 0.035, 0.06);
        for (let f = 0; f < 5; f++) {
            const fin = new THREE.Mesh(finGeo, cavityMat);
            fin.position.set(0, 0.2, -0.42 + f * 0.21);
            layerGroup.add(fin);
        }

        root.add(layerGroup);
    });

    root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
        }
    });

    return root;
}

export function findAnatomyModuleId(
    object: THREE.Object3D | null
): AnatomyModuleId | null {
    let current: THREE.Object3D | null = object;
    while (current) {
        if (current.name === "anatomy_fts") return "fts";
        if (current.name === "anatomy_vault") return "vault";
        if (current.name === "anatomy_fork") return "fork";
        current = current.parent;
    }
    return null;
}

export function syncSystemAnatomyWithState(
    root: THREE.Object3D,
    activeModuleId: AnatomyModuleId,
    isDark: boolean
) {
    root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
            if (!(mat instanceof THREE.MeshStandardMaterial)) continue;

            if (mat.name.startsWith("AnatomyBody_")) {
                mat.color.setHex(isDark ? 0x1c1f28 : 0xe4e1d8);
                mat.metalness = isDark ? 0.7 : 0.38;
            } else if (mat.name.startsWith("AnatomyLed_")) {
                const modId = mat.name.replace("AnatomyLed_", "") as AnatomyModuleId;
                const isActive = modId === activeModuleId;
                mat.emissiveIntensity = isActive
                    ? isDark
                        ? 1.9
                        : 1.25
                    : isDark
                      ? 0.65
                      : 0.4;
            } else if (mat.name.startsWith("AnatomyLabel_")) {
                const modId = mat.name.replace("AnatomyLabel_", "") as AnatomyModuleId;
                const cfg = SYSTEM_ANATOMY_MODULES.find((item) => item.id === modId);
                if (cfg) {
                    const prev = mat.map;
                    mat.map = createAnatomyLayerTexture(
                        cfg.indexCode,
                        cfg.shortLabel,
                        cfg.endpoint,
                        cfg.ledColor,
                        isDark,
                        cfg.id === activeModuleId
                    );
                    mat.needsUpdate = true;
                    if (prev) prev.dispose();
                }
            }
        }
    });
}
