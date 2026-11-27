import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";

// Shim FileReader agar GLTFExporter binary:true berjalan di Node.js.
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
        color: 0x1b1f26,
        roughness: 0.42,
        metalness: 0.28,
    });

    const trimMaterial = new THREE.MeshStandardMaterial({
        name: "CabinetTrimMat",
        color: 0x303642,
        roughness: 0.3,
        metalness: 0.65,
    });

    const accentMaterial = new THREE.MeshStandardMaterial({
        name: "BrandAccentMat",
        color: 0xd94e1f,
        emissive: 0xd94e1f,
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.4,
    });

    const paperMaterial = new THREE.MeshStandardMaterial({
        name: "CodeSheetMat",
        color: 0xf4f1ea,
        roughness: 0.78,
        metalness: 0.04,
    });

    const inkLineMaterial = new THREE.MeshStandardMaterial({
        name: "CodeLineMat",
        color: 0x3b4252,
        roughness: 0.6,
        metalness: 0.1,
    });

    const cabinetGroup = new THREE.Group();
    cabinetGroup.name = "cabinet_frame";

    const width = 2.25;
    const height = 2.15;
    const depth = 1.65;
    const wall = 0.1;

    // Dinding kiri, kanan, belakang, atas, bawah
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wall, height, depth), frameMaterial);
    leftWall.position.set(-width / 2 + wall / 2, 0, 0);
    cabinetGroup.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wall, height, depth), frameMaterial);
    rightWall.position.set(width / 2 - wall / 2, 0, 0);
    cabinetGroup.add(rightWall);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(width, height, wall), frameMaterial);
    backWall.position.set(0, 0, -depth / 2 + wall / 2);
    cabinetGroup.add(backWall);

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, wall * 1.15, depth + 0.06), trimMaterial);
    topCap.position.set(0, height / 2 - wall / 2, 0.01);
    cabinetGroup.add(topCap);

    const bottomBase = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, wall * 1.15, depth + 0.04), trimMaterial);
    bottomBase.position.set(0, -height / 2 + wall / 2, 0.01);
    cabinetGroup.add(bottomBase);

    // 4 kaki sudut kabinet
    const footGeo = new THREE.CylinderGeometry(0.08, 0.09, 0.09, 16);
    const footCoords = [
        [-width / 2 + 0.18, -height / 2 - 0.045, depth / 2 - 0.18],
        [width / 2 - 0.18, -height / 2 - 0.045, depth / 2 - 0.18],
        [-width / 2 + 0.18, -height / 2 - 0.045, -depth / 2 + 0.18],
        [width / 2 - 0.18, -height / 2 - 0.045, -depth / 2 + 0.18],
    ];
    for (const [fx, fy, fz] of footCoords) {
        const foot = new THREE.Mesh(footGeo, trimMaterial);
        foot.position.set(fx, fy, fz);
        cabinetGroup.add(foot);
    }

    // Sekat rak antar laci
    for (const dividerY of [0.32, -0.32]) {
        const divider = new THREE.Mesh(
            new THREE.BoxGeometry(width - wall * 1.8, 0.045, depth - wall),
            trimMaterial
        );
        divider.position.set(0, dividerY, 0.02);
        cabinetGroup.add(divider);
    }

    // Emblem geometris < / > di atas kabinet
    const crestGroup = new THREE.Group();
    crestGroup.name = "cabinet_crest";
    crestGroup.position.set(0, height / 2 + 0.14, -0.15);

    const barGeo = new THREE.BoxGeometry(0.06, 0.24, 0.06);
    const slash = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.05), accentMaterial);
    slash.rotation.z = -0.35;
    crestGroup.add(slash);

    const leftTop = new THREE.Mesh(barGeo, trimMaterial);
    leftTop.position.set(-0.28, 0.06, 0);
    leftTop.rotation.z = -0.75;
    crestGroup.add(leftTop);

    const leftBottom = new THREE.Mesh(barGeo, trimMaterial);
    leftBottom.position.set(-0.28, -0.06, 0);
    leftBottom.rotation.z = 0.75;
    crestGroup.add(leftBottom);

    const rightTop = new THREE.Mesh(barGeo, trimMaterial);
    rightTop.position.set(0.28, 0.06, 0);
    rightTop.rotation.z = 0.75;
    crestGroup.add(rightTop);

    const rightBottom = new THREE.Mesh(barGeo, trimMaterial);
    rightBottom.position.set(0.28, -0.06, 0);
    rightBottom.rotation.z = -0.75;
    crestGroup.add(rightBottom);

    cabinetGroup.add(crestGroup);
    root.add(cabinetGroup);

    // 3 Laci Interaktif: TypeScript (ts), SQL (sql), Python (py)
    const drawerSpecs = [
        { name: "drawer_ts", y: 0.64, ledColor: 0xd94e1f },
        { name: "drawer_sql", y: 0.0, ledColor: 0x0f766e },
        { name: "drawer_py", y: -0.64, ledColor: 0xd97706 },
    ];

    for (const spec of drawerSpecs) {
        const drawerGroup = new THREE.Group();
        drawerGroup.name = spec.name;
        drawerGroup.position.set(0, spec.y, 0);

        const drawerBodyMat = new THREE.MeshStandardMaterial({
            name: `${spec.name}_BodyMat`,
            color: 0x232832,
            roughness: 0.38,
            metalness: 0.32,
        });

        const ledMat = new THREE.MeshStandardMaterial({
            name: `${spec.name}_LedMat`,
            color: spec.ledColor,
            emissive: spec.ledColor,
            emissiveIntensity: 0.85,
            roughness: 0.2,
            metalness: 0.2,
        });

        const innerWidth = width - wall * 2.3;
        const drawerHeight = 0.54;
        const drawerDepth = depth - wall * 1.4;

        // Wadah laci bagian dalam (alas + samping + belakang)
        const trayBottom = new THREE.Mesh(
            new THREE.BoxGeometry(innerWidth, 0.04, drawerDepth),
            drawerBodyMat
        );
        trayBottom.position.set(0, -drawerHeight / 2 + 0.04, 0.02);
        drawerGroup.add(trayBottom);

        const trayLeft = new THREE.Mesh(
            new THREE.BoxGeometry(0.045, drawerHeight * 0.72, drawerDepth),
            drawerBodyMat
        );
        trayLeft.position.set(-innerWidth / 2 + 0.022, -0.05, 0.02);
        drawerGroup.add(trayLeft);

        const trayRight = new THREE.Mesh(
            new THREE.BoxGeometry(0.045, drawerHeight * 0.72, drawerDepth),
            drawerBodyMat
        );
        trayRight.position.set(innerWidth / 2 - 0.022, -0.05, 0.02);
        drawerGroup.add(trayRight);

        // Panel depan laci
        const frontFace = new THREE.Mesh(
            new THREE.BoxGeometry(innerWidth + 0.03, drawerHeight, 0.08),
            drawerBodyMat
        );
        frontFace.position.set(0, 0, depth / 2 - 0.02);
        drawerGroup.add(frontFace);

        // Strip indikator LED pada bagian atas panel depan
        const ledStrip = new THREE.Mesh(
            new THREE.BoxGeometry(0.56, 0.032, 0.03),
            ledMat
        );
        ledStrip.position.set(-innerWidth / 2 + 0.38, drawerHeight / 2 - 0.09, depth / 2 + 0.025);
        drawerGroup.add(ledStrip);

        // Gagang tarik metalik di tengah laci
        const handleBar = new THREE.Mesh(
            new THREE.BoxGeometry(0.68, 0.05, 0.05),
            trimMaterial
        );
        handleBar.position.set(0, -0.04, depth / 2 + 0.08);
        drawerGroup.add(handleBar);

        for (const hx of [-0.26, 0.26]) {
            const post = new THREE.Mesh(
                new THREE.BoxGeometry(0.045, 0.045, 0.07),
                trimMaterial
            );
            post.position.set(hx, -0.04, depth / 2 + 0.04);
            drawerGroup.add(post);
        }

        // Lembaran kertas kode di dalam laci
        for (let p = 0; p < 3; p++) {
            const sheet = new THREE.Mesh(
                new THREE.BoxGeometry(innerWidth - 0.28, 0.025, drawerDepth - 0.34),
                paperMaterial
            );
            sheet.position.set((p - 1) * 0.02, -0.14 + p * 0.055, 0.02 - p * 0.03);
            sheet.rotation.y = (p - 1) * 0.025;
            drawerGroup.add(sheet);

            // Garis representasi kode di atas kertas teratas
            if (p === 2) {
                for (let l = 0; l < 4; l++) {
                    const lineWidth = 0.55 + ((l * 17) % 5) * 0.14;
                    const codeBar = new THREE.Mesh(
                        new THREE.BoxGeometry(lineWidth, 0.008, 0.055),
                        l === 0 ? ledMat : inkLineMaterial
                    );
                    codeBar.position.set(
                        -0.5 + lineWidth / 2,
                        -0.14 + p * 0.055 + 0.017,
                        -0.25 + l * 0.16
                    );
                    drawerGroup.add(codeBar);
                }
            }
        }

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
