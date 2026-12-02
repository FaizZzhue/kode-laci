import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { PublicObjectShape } from "@/types/reactbits";

type ShapeMaterials = {
    bodyMat: THREE.MeshStandardMaterial;
    trimMat: THREE.MeshStandardMaterial;
    chromeMat: THREE.MeshStandardMaterial;
    cavityMat: THREE.MeshStandardMaterial;
    ledMat: THREE.MeshStandardMaterial;
    labelMat: THREE.MeshStandardMaterial;
};

export function populateArtifactShapeMesh(group: THREE.Group, shape: PublicObjectShape, mats: ShapeMaterials) {
    const { bodyMat, trimMat, chromeMat, cavityMat, ledMat, labelMat } = mats;

    if (shape === "cartridge") {
        group.add(new THREE.Mesh(new RoundedBoxGeometry(1.78, 1.18, 0.24, 3, 0.035), bodyMat));
        const bezel = new THREE.Mesh(new RoundedBoxGeometry(1.54, 0.92, 0.03, 2, 0.01), cavityMat);
        bezel.position.set(0, 0, 0.115);
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 0.85), labelMat);
        plate.position.set(0, 0, 0.133);
        const ledStrip = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.034, 0.055, 1, 0.01), ledMat);
        ledStrip.position.set(0.32, 0.605, 0);
        const handle = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.055, 0.055, 2, 0.014), chromeMat);
        handle.position.set(-0.46, 0.615, 0);
        group.add(bezel, plate, ledStrip, handle);
        return;
    }

    if (shape === "monolith") {
        const front = new THREE.Mesh(new RoundedBoxGeometry(1.68, 1.14, 0.1, 2, 0.025), bodyMat);
        front.position.set(0, 0, 0.09);
        const back = new THREE.Mesh(new RoundedBoxGeometry(1.76, 1.22, 0.09, 2, 0.025), trimMat);
        back.position.set(0, 0, -0.1);
        const coreGlow = new THREE.Mesh(new RoundedBoxGeometry(1.36, 0.82, 0.08, 1, 0.015), ledMat);
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.86), labelMat);
        plate.position.set(0, 0, 0.145);
        group.add(front, back, coreGlow, plate);

        const postGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.28, 12);
        for (const [px, py] of [[-0.74, 0.48], [0.74, 0.48], [-0.74, -0.48], [0.74, -0.48]]) {
            const post = new THREE.Mesh(postGeo, chromeMat);
            post.rotation.x = Math.PI / 2;
            post.position.set(px, py, 0);
            group.add(post);
        }
        return;
    }

    if (shape === "prism") {
        const hexCore = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.28, 6), bodyMat);
        hexCore.rotation.set(Math.PI / 2, Math.PI / 6, 0);
        const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.035, 12, 6), chromeMat);
        outerRing.position.set(0, 0, 0.145);
        const frontPod = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.96, 0.12, 2, 0.024), trimMat);
        frontPod.position.set(0, 0, 0.13);
        const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.84), labelMat);
        plate.position.set(0, 0, 0.195);
        const ledDot = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 16), ledMat);
        ledDot.rotation.x = Math.PI / 2;
        ledDot.position.set(0, 0.68, 0.15);
        group.add(hexCore, outerRing, frontPod, plate, ledDot);
        return;
    }

    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.24, 8), trimMat);
    core.rotation.set(Math.PI / 2, Math.PI / 8, 0);
    const frame = new THREE.Mesh(new RoundedBoxGeometry(1.74, 1.06, 0.18, 2, 0.03), bodyMat);
    frame.position.set(0, 0, 0.06);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.46, 0.86), labelMat);
    plate.position.set(0, 0, 0.155);
    const ledBar = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.036, 0.04, 1, 0.01), ledMat);
    ledBar.position.set(0, -0.55, 0.1);
    group.add(core, frame, plate, ledBar);

    const railGeo = new THREE.BoxGeometry(0.055, 0.86, 0.24);
    for (const side of [-1, 1]) {
        const rail = new THREE.Mesh(railGeo, chromeMat);
        rail.position.set(side * 0.9, 0, 0.06);
        group.add(rail);
    }
}
