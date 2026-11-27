import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

// Shim FileReader so GLTFExporter (binary: true) runs cleanly in Node.js.
if (typeof globalThis.FileReader === "undefined") {
    globalThis.FileReader = class NodeFileReader {
        onloadend = null;
        result = null;
        async readAsArrayBuffer(blob) {
            this.result = await blob.arrayBuffer();
            if (typeof this.onloadend === "function") {
                this.onloadend({ target: this });
            }
        }
    };
}

function buildKodeLaciCabinetScene() {
    const root = new THREE.Group();
    root.name = "kodelaci_cabinet";

    const frameMaterial = new THREE.MeshStandardMaterial({
        name: "CabinetFrameMat",
        color: 0x1a1c22,
        roughness: 0.34,
        metalness: 0.72,
    });

    const trimMaterial = new THREE.MeshStandardMaterial({
        name: "CabinetTrimMat",
        color: 0x353944,
        roughness: 0.24,
        metalness: 0.86,
    });

    const railMaterial = new THREE.MeshStandardMaterial({
        name: "CabinetRailMat",
        color: 0x9ca3af,
        roughness: 0.16,
        metalness: 0.94,
    });

    const cavityMaterial = new THREE.MeshStandardMaterial({
        name: "CabinetCavityMat",
        color: 0x0f1115,
        roughness: 0.65,
        metalness: 0.3,
    });

    const cardMaterial = new THREE.MeshStandardMaterial({
        name: "CodeSheetMat",
        color: 0xf4f2eb,
        roughness: 0.62,
        metalness: 0.06,
    });

    const inkLineMaterial = new THREE.MeshStandardMaterial({
        name: "CodeLineMat",
        color: 0x3f4654,
        roughness: 0.52,
        metalness: 0.12,
    });

    const cabinetGroup = new THREE.Group();
    cabinetGroup.name = "cabinet_frame";

    const width = 2.46;
    const height = 2.38;
    const depth = 1.78;
    const wall = 0.11;

    // Shared beveled geometries keep the exported GLB lightweight while preserving crisp chamfers
    const sideWallGeo = new RoundedBoxGeometry(wall, height, depth, 2, 0.028);
    const leftWall = new THREE.Mesh(sideWallGeo, frameMaterial);
    leftWall.position.set(-width / 2 + wall / 2, 0, 0);
    cabinetGroup.add(leftWall);

    const rightWall = new THREE.Mesh(sideWallGeo, frameMaterial);
    rightWall.position.set(width / 2 - wall / 2, 0, 0);
    cabinetGroup.add(rightWall);

    const backWall = new THREE.Mesh(
        new RoundedBoxGeometry(width, height, wall, 2, 0.028),
        frameMaterial
    );
    backWall.position.set(0, 0, -depth / 2 + wall / 2);
    cabinetGroup.add(backWall);

    const innerBack = new THREE.Mesh(
        new THREE.BoxGeometry(width - wall * 1.9, height - wall * 1.9, 0.03),
        cavityMaterial
    );
    innerBack.position.set(0, 0, -depth / 2 + wall + 0.015);
    cabinetGroup.add(innerBack);

    const topCap = new THREE.Mesh(
        new RoundedBoxGeometry(width + 0.06, wall * 1.25, depth + 0.06, 2, 0.032),
        trimMaterial
    );
    topCap.position.set(0, height / 2 - wall / 2, 0.01);
    cabinetGroup.add(topCap);

    const topPlate = new THREE.Mesh(
        new THREE.BoxGeometry(width - 0.18, 0.025, depth - 0.18),
        frameMaterial
    );
    topPlate.position.set(0, height / 2 + 0.02, 0.01);
    cabinetGroup.add(topPlate);

    const topAccentRail = new THREE.Mesh(
        new RoundedBoxGeometry(0.68, 0.024, 0.045, 1, 0.008),
        railMaterial
    );
    topAccentRail.position.set(-width / 2 + 0.52, height / 2 + 0.034, depth / 2 - 0.16);
    cabinetGroup.add(topAccentRail);

    const bottomBase = new THREE.Mesh(
        new RoundedBoxGeometry(width + 0.05, wall * 1.2, depth + 0.05, 2, 0.03),
        trimMaterial
    );
    bottomBase.position.set(0, -height / 2 + wall / 2, 0.01);
    cabinetGroup.add(bottomBase);

    const footGeo = new THREE.CylinderGeometry(0.09, 0.105, 0.09, 18);
    const padGeo = new THREE.CylinderGeometry(0.095, 0.1, 0.022, 18);
    const footCoords = [
        [-width / 2 + 0.22, -height / 2 - 0.045, depth / 2 - 0.22],
        [width / 2 - 0.22, -height / 2 - 0.045, depth / 2 - 0.22],
        [-width / 2 + 0.22, -height / 2 - 0.045, -depth / 2 + 0.22],
        [width / 2 - 0.22, -height / 2 - 0.045, -depth / 2 + 0.22],
    ];
    for (const [fx, fy, fz] of footCoords) {
        const foot = new THREE.Mesh(footGeo, railMaterial);
        foot.position.set(fx, fy, fz);
        cabinetGroup.add(foot);

        const pad = new THREE.Mesh(padGeo, cavityMaterial);
        pad.position.set(fx, fy - 0.048, fz);
        cabinetGroup.add(pad);
    }

    const louverGeo = new THREE.BoxGeometry(0.025, 0.042, depth * 0.62);
    for (const side of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
            const louver = new THREE.Mesh(louverGeo, cavityMaterial);
            louver.position.set(side * (width / 2 + 0.002), 0.72 - i * 0.28, -0.05);
            cabinetGroup.add(louver);
        }
    }

    const boltGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.02, 10);
    const boltPositions = [
        [-width / 2 + 0.12, height / 2 + 0.022, depth / 2 - 0.12],
        [width / 2 - 0.12, height / 2 + 0.022, depth / 2 - 0.12],
        [-width / 2 + 0.12, height / 2 + 0.022, -depth / 2 + 0.12],
        [width / 2 - 0.12, height / 2 + 0.022, -depth / 2 + 0.12],
    ];
    for (const [bx, by, bz] of boltPositions) {
        const bolt = new THREE.Mesh(boltGeo, railMaterial);
        bolt.position.set(bx, by, bz);
        cabinetGroup.add(bolt);
    }

    const dividerGeo = new THREE.BoxGeometry(width - wall * 1.9, 0.042, depth - wall * 1.15);
    for (const dividerY of [0.35, -0.35]) {
        const divider = new THREE.Mesh(dividerGeo, trimMaterial);
        divider.position.set(0, dividerY, 0.02);
        cabinetGroup.add(divider);
    }

    root.add(cabinetGroup);

    // Shared drawer sub-geometries
    const innerWidth = width - wall * 2.55;
    const drawerHeight = 0.6;
    const drawerDepth = depth - wall * 1.45;

    const trayBottomGeo = new THREE.BoxGeometry(innerWidth, 0.04, drawerDepth);
    const sideTrayGeo = new THREE.BoxGeometry(0.042, drawerHeight * 0.68, drawerDepth);
    const trayBackGeo = new THREE.BoxGeometry(innerWidth, drawerHeight * 0.68, 0.04);
    const railGeo = new THREE.BoxGeometry(0.024, 0.075, drawerDepth * 0.94);
    const frontFaceGeo = new RoundedBoxGeometry(innerWidth + 0.08, drawerHeight, 0.095, 2, 0.024);
    const bezelGeo = new THREE.BoxGeometry(1.18, 0.27, 0.024);
    const labelPlateGeo = new THREE.PlaneGeometry(1.12, 0.22);
    const ledChannelGeo = new THREE.BoxGeometry(0.46, 0.055, 0.02);
    const ledStripGeo = new RoundedBoxGeometry(0.4, 0.026, 0.026, 1, 0.008);
    const handleBarGeo = new RoundedBoxGeometry(0.86, 0.048, 0.048, 2, 0.016);
    const postGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.072, 10);
    const sheetGeo = new THREE.BoxGeometry(innerWidth - 0.24, 0.34, 0.022);
    const tabGeo = new THREE.BoxGeometry(0.36, 0.065, 0.024);

    const drawerSpecs = [
        { name: "drawer_ts", y: 0.7, ledColor: 0xd94e1f },
        { name: "drawer_sql", y: 0.0, ledColor: 0x10b981 },
        { name: "drawer_py", y: -0.7, ledColor: 0xf59e0b },
    ];

    for (const spec of drawerSpecs) {
        const drawerGroup = new THREE.Group();
        drawerGroup.name = spec.name;
        drawerGroup.position.set(0, spec.y, 0);

        const drawerBodyMat = new THREE.MeshStandardMaterial({
            name: `${spec.name}_BodyMat`,
            color: 0x22252e,
            roughness: 0.36,
            metalness: 0.64,
        });

        const ledMat = new THREE.MeshStandardMaterial({
            name: `${spec.name}_LedMat`,
            color: spec.ledColor,
            emissive: spec.ledColor,
            emissiveIntensity: 1.05,
            roughness: 0.18,
            metalness: 0.2,
        });

        const labelMat = new THREE.MeshStandardMaterial({
            name: `${spec.name}_LabelMat`,
            color: 0xf4f4f5,
            roughness: 0.22,
            metalness: 0.12,
        });

        const trayBottom = new THREE.Mesh(trayBottomGeo, drawerBodyMat);
        trayBottom.position.set(0, -drawerHeight / 2 + 0.045, 0.01);
        drawerGroup.add(trayBottom);

        const trayLeft = new THREE.Mesh(sideTrayGeo, drawerBodyMat);
        trayLeft.position.set(-innerWidth / 2 + 0.021, -0.055, 0.01);
        drawerGroup.add(trayLeft);

        const trayRight = new THREE.Mesh(sideTrayGeo, drawerBodyMat);
        trayRight.position.set(innerWidth / 2 - 0.021, -0.055, 0.01);
        drawerGroup.add(trayRight);

        const trayBack = new THREE.Mesh(trayBackGeo, drawerBodyMat);
        trayBack.position.set(0, -0.055, -drawerDepth / 2 + 0.03);
        drawerGroup.add(trayBack);

        for (const side of [-1, 1]) {
            const rail = new THREE.Mesh(railGeo, railMaterial);
            rail.position.set(side * (innerWidth / 2 + 0.018), -0.04, 0.0);
            drawerGroup.add(rail);
        }

        const frontFace = new THREE.Mesh(frontFaceGeo, drawerBodyMat);
        frontFace.position.set(0, 0, depth / 2 - 0.025);
        drawerGroup.add(frontFace);

        const bezel = new THREE.Mesh(bezelGeo, cavityMaterial);
        bezel.position.set(-0.34, 0.07, depth / 2 + 0.02);
        drawerGroup.add(bezel);

        const labelPlate = new THREE.Mesh(labelPlateGeo, labelMat);
        labelPlate.name = `${spec.name}_label_plate`;
        labelPlate.position.set(-0.34, 0.07, depth / 2 + 0.034);
        drawerGroup.add(labelPlate);

        const ledChannel = new THREE.Mesh(ledChannelGeo, cavityMaterial);
        ledChannel.position.set(0.68, 0.14, depth / 2 + 0.02);
        drawerGroup.add(ledChannel);

        const ledStrip = new THREE.Mesh(ledStripGeo, ledMat);
        ledStrip.name = `${spec.name}_led`;
        ledStrip.position.set(0.68, 0.14, depth / 2 + 0.028);
        drawerGroup.add(ledStrip);

        const handleBar = new THREE.Mesh(handleBarGeo, railMaterial);
        handleBar.position.set(0.16, -0.14, depth / 2 + 0.085);
        drawerGroup.add(handleBar);

        for (const hx of [-0.18, 0.5]) {
            const post = new THREE.Mesh(postGeo, trimMaterial);
            post.rotation.x = Math.PI / 2;
            post.position.set(hx, -0.14, depth / 2 + 0.048);
            drawerGroup.add(post);
        }

        const cardsGroup = new THREE.Group();
        cardsGroup.name = `${spec.name}_cards`;
        cardsGroup.position.set(0, -0.02, 0.02);

        for (let c = 0; c < 4; c++) {
            const cardZ = -0.04 + c * 0.2;
            const sheet = new THREE.Mesh(sheetGeo, cardMaterial);
            sheet.position.set(0, -0.02 + c * 0.012, cardZ);
            cardsGroup.add(sheet);

            const tab = new THREE.Mesh(tabGeo, c === 3 ? ledMat : trimMaterial);
            tab.position.set(-0.58 + c * 0.36, 0.17 + c * 0.012, cardZ);
            cardsGroup.add(tab);

            if (c === 3) {
                const lineWidths = [0.78, 1.12, 0.94, 0.62];
                lineWidths.forEach((lw, idx) => {
                    const codeBar = new THREE.Mesh(
                        new THREE.BoxGeometry(lw, 0.022, 0.008),
                        idx === 0 ? ledMat : inkLineMaterial
                    );
                    codeBar.position.set(
                        -0.7 + lw / 2,
                        0.09 - idx * 0.052,
                        cardZ + 0.014
                    );
                    cardsGroup.add(codeBar);
                });
            }
        }

        drawerGroup.add(cardsGroup);
        root.add(drawerGroup);
    }

    return root;
}

async function main() {
    const outDir = path.join(process.cwd(), "public", "models");
    fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, "kodelaci-cabinet.glb");

    const scene = buildKodeLaciCabinetScene();
    const exporter = new GLTFExporter();

    const buffer = await new Promise((resolve, reject) => {
        exporter.parse(
            scene,
            (result) => resolve(result),
            (error) => reject(error),
            { binary: true }
        );
    });

    fs.writeFileSync(outPath, Buffer.from(buffer));
    const stats = fs.statSync(outPath);
    console.log(`Generated ${outPath} (${stats.size} bytes)`);
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
