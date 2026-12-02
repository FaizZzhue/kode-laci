import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { createCartridgeLabelTexture } from "@/lib/three-artifacts";
import { getLanguageLabel } from "@/lib/utils";
import type { PublicRackItem } from "@/types/reactbits";

const RACK_SLOT_PREFIX = "rack_slot_";

/**
 * Builds the machined anodized-aluminum horizontal rail cradle holding public snippet cartridges.
 */
export function buildIndexRackBase(slotCount: number, isDark: boolean): THREE.Group {
    const group = new THREE.Group();
    group.name = "index_rack_base";

    const railWidth = Math.max(3.6, slotCount * 0.78 + 0.9);

    const frameMat = new THREE.MeshStandardMaterial({
        name: "RackFrameMat",
        color: isDark ? 0x181b22 : 0xd8d5cd,
        roughness: 0.34,
        metalness: isDark ? 0.74 : 0.42,
    });

    const chromeMat = new THREE.MeshStandardMaterial({
        name: "RackChromeMat",
        color: isDark ? 0xb4b8c2 : 0x78716c,
        roughness: 0.16,
        metalness: 0.94,
    });

    const cavityMat = new THREE.MeshStandardMaterial({
        name: "RackCavityMat",
        color: isDark ? 0x0b0c10 : 0x35332f,
        roughness: 0.72,
        metalness: 0.22,
    });

    // Machined horizontal base spine
    const plinth = new THREE.Mesh(
        new RoundedBoxGeometry(railWidth, 0.14, 1.38, 2, 0.025),
        frameMat
    );
    plinth.position.set(0, -0.78, 0);
    group.add(plinth);

    // Recessed cartridge guide channel
    const channel = new THREE.Mesh(
        new THREE.BoxGeometry(railWidth - 0.34, 0.04, 0.92),
        cavityMat
    );
    channel.position.set(0, -0.7, 0);
    group.add(channel);

    // Twin front & rear brushed-chrome alignment rails
    const railGeo = new THREE.CylinderGeometry(0.026, 0.026, railWidth - 0.18, 14);
    for (const rz of [-0.56, 0.56]) {
        const rail = new THREE.Mesh(railGeo, chromeMat);
        rail.rotation.z = Math.PI / 2;
        rail.position.set(0, -0.64, rz);
        group.add(rail);
    }

    // Left & right machined endcaps with Allen fasteners
    const endcapGeo = new RoundedBoxGeometry(0.14, 0.34, 1.44, 2, 0.024);
    for (const side of [-1, 1]) {
        const cap = new THREE.Mesh(endcapGeo, frameMat);
        cap.position.set(side * (railWidth / 2 - 0.04), -0.68, 0);
        group.add(cap);
    }

    group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
        }
    });

    return group;
}

/**
 * Builds an individual interactive 3D snippet cartridge seated inside the public index rack.
 */
export function buildRackCartridgeSlot(
    item: PublicRackItem,
    index: number,
    total: number,
    isDark: boolean
): THREE.Group {
    const slotGroup = new THREE.Group();
    slotGroup.name = `${RACK_SLOT_PREFIX}${index}`;

    const spacing = 0.68;
    const baseX = (index - (total - 1) / 2) * spacing;
    const arcZ = -Math.abs(index - (total - 1) / 2) * 0.08;

    slotGroup.position.set(baseX, 0.04, arcZ);
    slotGroup.userData.baseX = baseX;
    slotGroup.userData.baseY = 0.04;
    slotGroup.userData.baseZ = arcZ;
    slotGroup.userData.slotIndex = index;
    slotGroup.userData.itemId = item.id;

    const bodyMat = new THREE.MeshStandardMaterial({
        name: `RackCartridgeBody_${index}`,
        color: isDark ? 0x1f222b : 0xe6e3da,
        roughness: 0.34,
        metalness: isDark ? 0.68 : 0.38,
    });

    const chromeMat = new THREE.MeshStandardMaterial({
        name: `RackCartridgeChrome_${index}`,
        color: isDark ? 0xb4b8c2 : 0x78716c,
        roughness: 0.16,
        metalness: 0.94,
    });

    const ledColor = item.isPublic ? 0x10b981 : 0xf59e0b;
    const ledMat = new THREE.MeshStandardMaterial({
        name: `RackCartridgeLed_${index}`,
        color: ledColor,
        emissive: ledColor,
        emissiveIntensity: isDark ? 1.15 : 0.75,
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
        roughness: 0.24,
        metalness: 0.08,
    });

    // Angled standing aluminum cartridge slab (oriented so faceplates catch the camera cleanly)
    const slab = new THREE.Mesh(
        new RoundedBoxGeometry(1.42, 0.96, 0.16, 2, 0.025),
        bodyMat
    );
    slotGroup.add(slab);

    // Front etched faceplate
    const labelPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.74), labelMat);
    labelPlane.position.set(0, 0.01, 0.083);
    slotGroup.add(labelPlane);

    // Top milled LED strip
    const ledStrip = new THREE.Mesh(
        new RoundedBoxGeometry(0.56, 0.028, 0.045, 1, 0.008),
        ledMat
    );
    ledStrip.position.set(0, 0.495, 0.01);
    slotGroup.add(ledStrip);

    // Subtle top chrome index pull tab
    const pullTab = new THREE.Mesh(
        new RoundedBoxGeometry(0.32, 0.04, 0.036, 1, 0.008),
        chromeMat
    );
    pullTab.position.set(-0.42, 0.5, 0);
    slotGroup.add(pullTab);

    // Slight angled louver pitch like precision records in an open rack
    slotGroup.rotation.y = -0.34;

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
    activeItemId: string | null,
    isDark: boolean
) {
    root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];

        for (const mat of mats) {
            if (!(mat instanceof THREE.MeshStandardMaterial)) continue;

            if (mat.name === "RackFrameMat") {
                mat.color.setHex(isDark ? 0x181b22 : 0xd8d5cd);
                mat.metalness = isDark ? 0.74 : 0.42;
            } else if (mat.name === "RackChromeMat" || mat.name.startsWith("RackCartridgeChrome_")) {
                mat.color.setHex(isDark ? 0xb4b8c2 : 0x78716c);
            } else if (mat.name.startsWith("RackCartridgeBody_")) {
                mat.color.setHex(isDark ? 0x1f222b : 0xe6e3da);
                mat.metalness = isDark ? 0.68 : 0.38;
            } else if (mat.name.startsWith("RackCartridgeLed_")) {
                const idx = Number.parseInt(mat.name.replace("RackCartridgeLed_", ""), 10);
                const item = items[idx];
                const isActive = Boolean(item && item.id === activeItemId);
                mat.emissiveIntensity = isActive
                    ? isDark
                        ? 2.2
                        : 1.45
                    : isDark
                      ? 1.0
                      : 0.65;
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
