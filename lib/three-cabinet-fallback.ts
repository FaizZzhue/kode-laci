import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { CABINET_DRAWER_SLOTS } from "@/constants/reactbits";
import type { CabinetDrawerConfig } from "@/types/reactbits";

// Mirrors the GLB node hierarchy so drawer interactions still work if the .glb request fails.
export function buildProceduralCabinetFallback(drawers: readonly CabinetDrawerConfig[], isDark: boolean): THREE.Group {
    const root = new THREE.Group();
    root.name = "procedural_kodelaci_cabinet";

    const frameMat = new THREE.MeshStandardMaterial({
        name: "CabinetFrameMat", color: isDark ? 0x1a1c22 : 0xd6d3cb, roughness: 0.34, metalness: 0.72,
    });
    const trimMat = new THREE.MeshStandardMaterial({
        name: "CabinetTrimMat", color: isDark ? 0x353944 : 0xa8a29e, roughness: 0.24, metalness: 0.86,
    });
    const railMat = new THREE.MeshStandardMaterial({
        name: "CabinetRailMat", color: 0xa1a1aa, roughness: 0.18, metalness: 0.92,
    });
    const cardMat = new THREE.MeshStandardMaterial({
        name: "CodeSheetMat", color: 0xf4f2eb, roughness: 0.62, metalness: 0.06,
    });

    const width = 2.46, height = 2.38, depth = 1.78, wall = 0.11;
    const frameGroup = new THREE.Group();
    frameGroup.name = "cabinet_frame";

    const sideGeo = new RoundedBoxGeometry(wall, height, depth, 3, 0.025);
    const leftWall = new THREE.Mesh(sideGeo, frameMat);
    leftWall.position.set(-width / 2 + wall / 2, 0, 0);
    const rightWall = new THREE.Mesh(sideGeo, frameMat);
    rightWall.position.set(width / 2 - wall / 2, 0, 0);
    const backWall = new THREE.Mesh(new RoundedBoxGeometry(width, height, wall, 3, 0.025), frameMat);
    backWall.position.set(0, 0, -depth / 2 + wall / 2);
    const topCap = new THREE.Mesh(new RoundedBoxGeometry(width + 0.06, wall * 1.25, depth + 0.06, 3, 0.03), trimMat);
    topCap.position.set(0, height / 2 - wall / 2, 0.01);
    const bottomBase = new THREE.Mesh(new RoundedBoxGeometry(width + 0.05, wall * 1.2, depth + 0.05, 3, 0.03), trimMat);
    bottomBase.position.set(0, -height / 2 + wall / 2, 0.01);
    frameGroup.add(leftWall, rightWall, backWall, topCap, bottomBase);

    for (const dividerY of [0.35, -0.35]) {
        const divider = new THREE.Mesh(new THREE.BoxGeometry(width - wall * 1.9, 0.042, depth - wall * 1.15), trimMat);
        divider.position.set(0, dividerY, 0.02);
        frameGroup.add(divider);
    }
    root.add(frameGroup);

    const innerWidth = width - wall * 2.55, drawerHeight = 0.6, drawerDepth = depth - wall * 1.45;
    CABINET_DRAWER_SLOTS.forEach((slot) => {
        const cfg = drawers.find((d) => d.nodeName === slot.nodeName);
        const ledColor = new THREE.Color(cfg ? cfg.ledColor : slot.defaultLed);

        const drawerGroup = new THREE.Group();
        drawerGroup.name = slot.nodeName;
        drawerGroup.position.set(0, slot.y, 0);

        const bodyMat = new THREE.MeshStandardMaterial({
            name: `${slot.nodeName}_BodyMat`, color: isDark ? 0x22252e : 0xe7e5df, roughness: 0.36, metalness: 0.64,
        });
        const ledMat = new THREE.MeshStandardMaterial({
            name: `${slot.nodeName}_LedMat`, color: ledColor, emissive: ledColor,
            emissiveIntensity: isDark ? 1.2 : 0.75, roughness: 0.18, metalness: 0.2,
        });
        const labelMat = new THREE.MeshStandardMaterial({
            name: `${slot.nodeName}_LabelMat`, color: 0xf4f4f5, roughness: 0.22, metalness: 0.12,
        });

        const tray = new THREE.Mesh(new THREE.BoxGeometry(innerWidth, 0.04, drawerDepth), bodyMat);
        tray.position.set(0, -drawerHeight / 2 + 0.045, 0.01);
        const frontFace = new THREE.Mesh(new RoundedBoxGeometry(innerWidth + 0.08, drawerHeight, 0.095, 3, 0.024), bodyMat);
        frontFace.position.set(0, 0, depth / 2 - 0.025);
        const labelPlate = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.22), labelMat);
        labelPlate.name = `${slot.nodeName}_label_plate`;
        labelPlate.position.set(-0.34, 0.07, depth / 2 + 0.034);
        const ledStrip = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.026, 0.026, 2, 0.01), ledMat);
        ledStrip.position.set(0.68, 0.14, depth / 2 + 0.028);
        const handleBar = new THREE.Mesh(new RoundedBoxGeometry(0.86, 0.048, 0.048, 2, 0.016), railMat);
        handleBar.position.set(0.16, -0.14, depth / 2 + 0.085);
        drawerGroup.add(tray, frontFace, labelPlate, ledStrip, handleBar);

        const cardsGroup = new THREE.Group();
        cardsGroup.name = `${slot.nodeName}_cards`;
        cardsGroup.position.set(0, -0.02, 0.02);
        for (let c = 0; c < 4; c++) {
            const sheet = new THREE.Mesh(new RoundedBoxGeometry(innerWidth - 0.24, 0.34, 0.022, 2, 0.006), cardMat);
            sheet.position.set(0, -0.02 + c * 0.012, -0.04 + c * 0.2);
            cardsGroup.add(sheet);
        }
        drawerGroup.add(cardsGroup);
        root.add(drawerGroup);
    });

    return root;
}
