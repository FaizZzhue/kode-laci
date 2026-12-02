import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { VaultLockMode } from "@/types/reactbits";

export function buildVaultLock(mode: VaultLockMode, isDark: boolean): THREE.Group {
    const root = new THREE.Group();
    root.name = "vault_lock";

    const bodyMat = new THREE.MeshStandardMaterial({
        name: "ArtifactBodyMat", color: isDark ? 0x191c24 : 0xdedbd2, roughness: 0.34, metalness: isDark ? 0.74 : 0.42,
    });
    const trimMat = new THREE.MeshStandardMaterial({
        name: "ArtifactTrimMat", color: isDark ? 0x313542 : 0xb2ada2, roughness: 0.24, metalness: isDark ? 0.86 : 0.56,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
        name: "ArtifactChromeMat", color: isDark ? 0xb4b8c2 : 0x78716c, roughness: 0.15, metalness: 0.94,
    });
    const cavityMat = new THREE.MeshStandardMaterial({
        name: "ArtifactCavityMat", color: isDark ? 0x0b0c10 : 0x35332f, roughness: 0.72, metalness: 0.22,
    });
    const accentHex = mode === "register" ? 0x10b981 : isDark ? 0xf59e0b : 0xd94e1f;
    const ledMat = new THREE.MeshStandardMaterial({
        name: "VaultLedMat", color: accentHex, emissive: accentHex, emissiveIntensity: isDark ? 1.5 : 0.95, roughness: 0.18, metalness: 0.2,
    });

    root.add(new THREE.Mesh(new RoundedBoxGeometry(2.15, 2.15, 0.56, 3, 0.1), bodyMat));

    const boltGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.06, 6);
    for (const [bx, by] of [[-0.82, 0.82], [0.82, 0.82], [-0.82, -0.82], [0.82, -0.82]]) {
        const bolt = new THREE.Mesh(boltGeo, chromeMat);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(bx, by, 0.285);
        root.add(bolt);
    }

    const dialRecess = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.08, 36), cavityMat);
    dialRecess.rotation.x = Math.PI / 2;
    dialRecess.position.set(0, 0, 0.26);
    root.add(dialRecess);

    const outerRing = new THREE.Group();
    outerRing.name = "vault_ring_outer";
    outerRing.position.set(0, 0, 0.34);
    outerRing.add(new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.085, 16, 48), trimMat));
    const notchGeo = new THREE.BoxGeometry(0.04, 0.11, 0.05);
    for (let i = 0; i < 12; i++) {
        const angle = (i / 12) * Math.PI * 2;
        const notch = new THREE.Mesh(notchGeo, i % 3 === 0 ? ledMat : chromeMat);
        notch.position.set(Math.cos(angle) * 0.72, Math.sin(angle) * 0.72, 0.065);
        notch.rotation.z = angle + Math.PI / 2;
        outerRing.add(notch);
    }
    root.add(outerRing);

    const innerRing = new THREE.Group();
    innerRing.name = "vault_ring_inner";
    innerRing.position.set(0, 0, 0.42);
    innerRing.add(new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 14, 40), chromeMat));
    const pinGeo = new THREE.BoxGeometry(0.14, 0.045, 0.08);
    for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        const lug = new THREE.Mesh(pinGeo, trimMat);
        lug.position.set(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0.03);
        lug.rotation.z = a;
        innerRing.add(lug);
    }
    root.add(innerRing);

    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 12, 36), ledMat);
    ledRing.position.set(0, 0, 0.46);
    const coreCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.14, 24), bodyMat);
    coreCap.rotation.x = Math.PI / 2;
    coreCap.position.set(0, 0, 0.44);
    const keySlot = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 0.04), ledMat);
    keySlot.position.set(0, 0, 0.51);
    root.add(ledRing, coreCap, keySlot);

    root.traverse((obj) => { if (obj instanceof THREE.Mesh) { obj.castShadow = true; obj.receiveShadow = true; } });
    return root;
}

export function syncVaultLockWithTheme(root: THREE.Object3D, mode: VaultLockMode, isDark: boolean) {
    const accentHex = mode === "register" ? 0x10b981 : isDark ? 0xf59e0b : 0xd94e1f;
    root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
            if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
            if (mat.name === "ArtifactBodyMat") { mat.color.setHex(isDark ? 0x191c24 : 0xdedbd2); mat.metalness = isDark ? 0.74 : 0.42; }
            else if (mat.name === "ArtifactTrimMat") { mat.color.setHex(isDark ? 0x313542 : 0xb2ada2); mat.metalness = isDark ? 0.86 : 0.56; }
            else if (mat.name === "VaultLedMat") { mat.color.setHex(accentHex); mat.emissive.setHex(accentHex); mat.emissiveIntensity = isDark ? 1.5 : 0.95; }
        }
    });
}
