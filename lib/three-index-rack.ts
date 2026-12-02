import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createCartridgeLabelTexture } from "@/lib/three-artifacts";
import { getLanguageLabel } from "@/lib/utils";
import type { PublicObjectShape, PublicRackItem } from "@/types/reactbits";

const RACK_SLOT_PREFIX = "rack_slot_";
const SHAPE_CYCLE: readonly PublicObjectShape[] = [
    "cartridge",
    "monolith",
    "prism",
    "octa",
];

/**
 * Deterministic pseudo-random helper so scattered 3D orbit positions feel organic
 * without causing hydration mismatch or erratic jumps between renders.
 */
function seededOffset(seed: number): number {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
}

/**
 * Builds an individual interactive 3D snippet object with varied industrial hardware geometry
 * (Cartridge Slab, Dual-Plate Monolith, Machined Hex Prism, or Octa Data Module).
 */
export function buildRackCartridgeSlot(
    item: PublicRackItem,
    index: number,
    total: number,
    isDark: boolean
): THREE.Group {
    const slotGroup = new THREE.Group();
    slotGroup.name = `${RACK_SLOT_PREFIX}${index}`;

    const shape = SHAPE_CYCLE[index % SHAPE_CYCLE.length];

    // Precompute deterministic spatial orbit coordinates for "orbit" mode
    const ringAngle = (index / Math.max(total, 1)) * Math.PI * 2 + 0.35;
    const radiusX = 2.1 + seededOffset(index + 1) * 1.45;
    const orbitX = Math.cos(ringAngle) * radiusX;
    const orbitY = (seededOffset(index + 17) - 0.45) * 1.25 + 0.15;
    const orbitZ = Math.sin(ringAngle) * 1.45 - 0.35;

    slotGroup.position.set(orbitX, orbitY, orbitZ);
    slotGroup.userData.slotIndex = index;
    slotGroup.userData.itemId = item.id;
    slotGroup.userData.shape = shape;
    slotGroup.userData.orbitX = orbitX;
    slotGroup.userData.orbitY = orbitY;
    slotGroup.userData.orbitZ = orbitZ;
    slotGroup.userData.phase = index * 0.95 + seededOffset(index + 31) * Math.PI;
    slotGroup.userData.tiltZ = (seededOffset(index + 43) - 0.5) * 0.14;

    const bodyMat = new THREE.MeshStandardMaterial({
        name: `RackCartridgeBody_${index}`,
        color: isDark ? 0x1e212a : 0xe5e2d9,
        roughness: 0.34,
        metalness: isDark ? 0.7 : 0.4,
    });

    const trimMat = new THREE.MeshStandardMaterial({
        name: `RackCartridgeTrim_${index}`,
        color: isDark ? 0x323644 : 0xb4afa4,
        roughness: 0.24,
        metalness: isDark ? 0.84 : 0.56,
    });

    const chromeMat = new THREE.MeshStandardMaterial({
        name: `RackCartridgeChrome_${index}`,
        color: isDark ? 0xb4b8c2 : 0x78716c,
        roughness: 0.16,
        metalness: 0.94,
    });

    const cavityMat = new THREE.MeshStandardMaterial({
        name: `RackCartridgeCavity_${index}`,
        color: isDark ? 0x0b0c10 : 0x35332f,
        roughness: 0.7,
        metalness: 0.24,
    });

    const ledColor = item.isPublic ? 0x10b981 : 0xf59e0b;
    const ledMat = new THREE.MeshStandardMaterial({
        name: `RackCartridgeLed_${index}`,
        color: ledColor,
        emissive: ledColor,
        emissiveIntensity: isDark ? 1.2 : 0.78,
        roughness: 0.18,
        metalness: 0.2,
    });

    const labelMat = new THREE.MeshStandardMaterial({
        name: `RackCartridgeLabel_${index}`,
        map: createCartridgeLabelTexture(
            {
                title: item.title,
                language: getLanguageLabel(item.language),
                slugLabel: item.slug ? `/s/${item.slug}` : "/s/public",
                isPublic: item.isPublic,
                subtitle: item.authorUsername ? `@${item.authorUsername}` : undefined,
            },
            isDark
        ),
        color: 0xffffff,
        roughness: 0.22,
        metalness: 0.08,
    });

    if (shape === "cartridge") {
        // Classic precision aluminum cartridge with side ribs & top chrome handle
        const slab = new THREE.Mesh(
            new RoundedBoxGeometry(1.78, 1.18, 0.24, 3, 0.035),
            bodyMat
        );
        slotGroup.add(slab);

        const bezel = new THREE.Mesh(
            new RoundedBoxGeometry(1.54, 0.92, 0.03, 2, 0.01),
            cavityMat
        );
        bezel.position.set(0, 0, 0.115);
        slotGroup.add(bezel);

        const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 0.85), labelMat);
        plate.position.set(0, 0, 0.133);
        slotGroup.add(plate);

        const ledStrip = new THREE.Mesh(
            new RoundedBoxGeometry(0.68, 0.034, 0.055, 1, 0.01),
            ledMat
        );
        ledStrip.position.set(0.32, 0.605, 0);
        slotGroup.add(ledStrip);

        const handle = new THREE.Mesh(
            new RoundedBoxGeometry(0.46, 0.055, 0.055, 2, 0.014),
            chromeMat
        );
        handle.position.set(-0.46, 0.615, 0);
        slotGroup.add(handle);
    } else if (shape === "monolith") {
        // Dual-plate suspended monolith held together by 4 chrome corner standoffs
        const frontPlate = new THREE.Mesh(
            new RoundedBoxGeometry(1.68, 1.14, 0.1, 2, 0.025),
            bodyMat
        );
        frontPlate.position.set(0, 0, 0.09);
        slotGroup.add(frontPlate);

        const backPlate = new THREE.Mesh(
            new RoundedBoxGeometry(1.76, 1.22, 0.09, 2, 0.025),
            trimMat
        );
        backPlate.position.set(0, 0, -0.1);
        slotGroup.add(backPlate);

        const coreGlow = new THREE.Mesh(
            new RoundedBoxGeometry(1.36, 0.82, 0.08, 1, 0.015),
            ledMat
        );
        slotGroup.add(coreGlow);

        const postGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.28, 12);
        for (const [px, py] of [
            [-0.74, 0.48],
            [0.74, 0.48],
            [-0.74, -0.48],
            [0.74, -0.48],
        ]) {
            const post = new THREE.Mesh(postGeo, chromeMat);
            post.rotation.x = Math.PI / 2;
            post.position.set(px, py, 0);
            slotGroup.add(post);
        }

        const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.86), labelMat);
        plate.position.set(0, 0, 0.145);
        slotGroup.add(plate);
    } else if (shape === "prism") {
        // Machined hexagonal housing framing the floating code faceplate
        const hexCore = new THREE.Mesh(
            new THREE.CylinderGeometry(0.88, 0.88, 0.28, 6),
            bodyMat
        );
        hexCore.rotation.x = Math.PI / 2;
        hexCore.rotation.y = Math.PI / 6;
        slotGroup.add(hexCore);

        const outerRing = new THREE.Mesh(
            new THREE.TorusGeometry(0.84, 0.035, 12, 6),
            chromeMat
        );
        outerRing.position.set(0, 0, 0.145);
        slotGroup.add(outerRing);

        const frontPod = new THREE.Mesh(
            new RoundedBoxGeometry(1.56, 0.96, 0.12, 2, 0.024),
            trimMat
        );
        frontPod.position.set(0, 0, 0.13);
        slotGroup.add(frontPod);

        const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.84), labelMat);
        plate.position.set(0, 0, 0.195);
        slotGroup.add(plate);

        const ledDot = new THREE.Mesh(
            new THREE.CylinderGeometry(0.055, 0.055, 0.05, 16),
            ledMat
        );
        ledDot.rotation.x = Math.PI / 2;
        ledDot.position.set(0, 0.68, 0.15);
        slotGroup.add(ledDot);
    } else {
        // Octagonal data vault cassette with chamfered wing guards & recessed rails
        const core = new THREE.Mesh(
            new THREE.CylinderGeometry(0.92, 0.92, 0.24, 8),
            trimMat
        );
        core.rotation.x = Math.PI / 2;
        core.rotation.y = Math.PI / 8;
        slotGroup.add(core);

        const frame = new THREE.Mesh(
            new RoundedBoxGeometry(1.74, 1.06, 0.18, 2, 0.03),
            bodyMat
        );
        frame.position.set(0, 0, 0.06);
        slotGroup.add(frame);

        const railGeo = new THREE.BoxGeometry(0.055, 0.86, 0.24);
        for (const side of [-1, 1]) {
            const rail = new THREE.Mesh(railGeo, chromeMat);
            rail.position.set(side * 0.9, 0, 0.06);
            slotGroup.add(rail);
        }

        const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 0.86), labelMat);
        plate.position.set(0, 0, 0.155);
        slotGroup.add(plate);

        const ledBar = new THREE.Mesh(
            new RoundedBoxGeometry(0.76, 0.036, 0.04, 1, 0.01),
            ledMat
        );
        ledBar.position.set(0, -0.55, 0.1);
        slotGroup.add(ledBar);
    }

    slotGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
        }
    });

    return slotGroup;
}

export function findRackSlotIndex(object: THREE.Object3D | null): number | null {
    let current: THREE.Object3D | null = object;
    while (current) {
        if (current.name.startsWith(RACK_SLOT_PREFIX)) {
            const parsed = Number.parseInt(current.name.slice(RACK_SLOT_PREFIX.length), 10);
            return Number.isNaN(parsed) ? null : parsed;
        }
        current = current.parent;
    }
    return null;
}

export function syncIndexRackTheme(
    root: THREE.Object3D,
    items: readonly PublicRackItem[],
    selectedItemId: string | null,
    isDark: boolean
) {
    root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

        for (const mat of mats) {
            if (!(mat instanceof THREE.MeshStandardMaterial)) continue;

            if (mat.name.startsWith("RackCartridgeBody_")) {
                mat.color.setHex(isDark ? 0x1e212a : 0xe5e2d9);
                mat.metalness = isDark ? 0.7 : 0.4;
            } else if (mat.name.startsWith("RackCartridgeTrim_")) {
                mat.color.setHex(isDark ? 0x323644 : 0xb4afa4);
                mat.metalness = isDark ? 0.84 : 0.56;
            } else if (mat.name.startsWith("RackCartridgeChrome_")) {
                mat.color.setHex(isDark ? 0xb4b8c2 : 0x78716c);
            } else if (mat.name.startsWith("RackCartridgeLed_")) {
                const idx = Number.parseInt(mat.name.replace("RackCartridgeLed_", ""), 10);
                const item = items[idx];
                const isSelected = Boolean(item && item.id === selectedItemId);
                mat.emissiveIntensity = isSelected
                    ? isDark
                        ? 2.4
                        : 1.55
                    : isDark
                      ? 1.05
                      : 0.72;
            } else if (mat.name.startsWith("RackCartridgeLabel_")) {
                const idx = Number.parseInt(mat.name.replace("RackCartridgeLabel_", ""), 10);
                const item = items[idx];
                if (item) {
                    const prev = mat.map;
                    mat.map = createCartridgeLabelTexture(
                        {
                            title: item.title,
                            language: getLanguageLabel(item.language),
                            slugLabel: item.slug ? `/s/${item.slug}` : "/s/public",
                            isPublic: item.isPublic,
                            subtitle: item.authorUsername
                                ? `@${item.authorUsername}`
                                : undefined,
                        },
                        isDark
                    );
                    mat.needsUpdate = true;
                    if (prev) prev.dispose();
                }
            }
        }
    });
}
