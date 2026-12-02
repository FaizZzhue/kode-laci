import * as THREE from "three";
import { createCartridgeLabelTexture } from "@/lib/three-cartridge";
import { populateArtifactShapeMesh } from "@/lib/three-rack-shapes";
import { getLanguageLabel } from "@/lib/utils";
import type { PublicObjectShape, PublicRackItem } from "@/types/reactbits";

const RACK_SLOT_PREFIX = "rack_slot_";
const SHAPE_CYCLE: readonly PublicObjectShape[] = ["cartridge", "monolith", "prism", "octa"];

// Deterministic pseudo-random offset prevents hydration drift across renders.
function seededOffset(seed: number): number {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
}

export function buildRackCartridgeSlot(item: PublicRackItem, index: number, total: number, isDark: boolean): THREE.Group {
    const slotGroup = new THREE.Group();
    slotGroup.name = `${RACK_SLOT_PREFIX}${index}`;

    const shape = SHAPE_CYCLE[index % SHAPE_CYCLE.length];
    const ringAngle = (index / Math.max(total, 1)) * Math.PI * 2 + 0.35;
    const radiusX = 2.1 + seededOffset(index + 1) * 1.45;
    const orbitX = Math.cos(ringAngle) * radiusX;
    const orbitY = (seededOffset(index + 17) - 0.45) * 1.25 + 0.15;
    const orbitZ = Math.sin(ringAngle) * 1.45 - 0.35;

    slotGroup.position.set(orbitX, orbitY, orbitZ);
    slotGroup.userData = {
        slotIndex: index, itemId: item.id, shape, orbitX, orbitY, orbitZ,
        phase: index * 0.95 + seededOffset(index + 31) * Math.PI,
        tiltZ: (seededOffset(index + 43) - 0.5) * 0.14,
    };

    const ledColor = item.isPublic ? 0x10b981 : 0xf59e0b;
    populateArtifactShapeMesh(slotGroup, shape, {
        bodyMat: new THREE.MeshStandardMaterial({
            name: `RackCartridgeBody_${index}`, color: isDark ? 0x1e212a : 0xe5e2d9, roughness: 0.34, metalness: isDark ? 0.7 : 0.4,
        }),
        trimMat: new THREE.MeshStandardMaterial({
            name: `RackCartridgeTrim_${index}`, color: isDark ? 0x323644 : 0xb4afa4, roughness: 0.24, metalness: isDark ? 0.84 : 0.56,
        }),
        chromeMat: new THREE.MeshStandardMaterial({
            name: `RackCartridgeChrome_${index}`, color: isDark ? 0xb4b8c2 : 0x78716c, roughness: 0.16, metalness: 0.94,
        }),
        cavityMat: new THREE.MeshStandardMaterial({
            name: `RackCartridgeCavity_${index}`, color: isDark ? 0x0b0c10 : 0x35332f, roughness: 0.7, metalness: 0.24,
        }),
        ledMat: new THREE.MeshStandardMaterial({
            name: `RackCartridgeLed_${index}`, color: ledColor, emissive: ledColor,
            emissiveIntensity: isDark ? 1.2 : 0.78, roughness: 0.18, metalness: 0.2,
        }),
        labelMat: new THREE.MeshStandardMaterial({
            name: `RackCartridgeLabel_${index}`,
            map: createCartridgeLabelTexture({
                title: item.title, language: getLanguageLabel(item.language),
                slugLabel: item.slug ? `/s/${item.slug}` : "/s/public",
                isPublic: item.isPublic, subtitle: item.authorUsername ? `@${item.authorUsername}` : undefined,
            }, isDark),
            color: 0xffffff, roughness: 0.22, metalness: 0.08,
        }),
    });

    slotGroup.traverse((obj) => { if (obj instanceof THREE.Mesh) { obj.castShadow = true; obj.receiveShadow = true; } });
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

export function syncIndexRackTheme(root: THREE.Object3D, items: readonly PublicRackItem[], selectedItemId: string | null, isDark: boolean) {
    root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
            if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
            if (mat.name.startsWith("RackCartridgeBody_")) { mat.color.setHex(isDark ? 0x1e212a : 0xe5e2d9); mat.metalness = isDark ? 0.7 : 0.4; }
            else if (mat.name.startsWith("RackCartridgeTrim_")) { mat.color.setHex(isDark ? 0x323644 : 0xb4afa4); mat.metalness = isDark ? 0.84 : 0.56; }
            else if (mat.name.startsWith("RackCartridgeChrome_")) { mat.color.setHex(isDark ? 0xb4b8c2 : 0x78716c); }
            else if (mat.name.startsWith("RackCartridgeLed_")) {
                const item = items[Number.parseInt(mat.name.replace("RackCartridgeLed_", ""), 10)];
                mat.emissiveIntensity = item?.id === selectedItemId ? (isDark ? 2.4 : 1.55) : isDark ? 1.05 : 0.72;
            } else if (mat.name.startsWith("RackCartridgeLabel_")) {
                const item = items[Number.parseInt(mat.name.replace("RackCartridgeLabel_", ""), 10)];
                if (item) {
                    const prev = mat.map;
                    mat.map = createCartridgeLabelTexture({
                        title: item.title, language: getLanguageLabel(item.language),
                        slugLabel: item.slug ? `/s/${item.slug}` : "/s/public",
                        isPublic: item.isPublic, subtitle: item.authorUsername ? `@${item.authorUsername}` : undefined,
                    }, isDark);
                    mat.needsUpdate = true;
                    if (prev) prev.dispose();
                }
            }
        }
    });
}
