import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createArchitecturalGridTexture } from "@/lib/three-grid-texture";

export type StudioSceneOptions = {
    container: HTMLDivElement;
    isDark: boolean;
    fov: number;
    cameraPos: [number, number, number];
    controlsTarget?: [number, number, number];
    minPolarAngle?: number;
    maxPolarAngle?: number;
    floorY: number;
    gridSize?: number;
    shadowExtent?: number;
    maxPixelRatio?: number;
    powerPreference?: WebGLPowerPreference;
};

export type StudioSceneHandle = {
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    stageGroup: THREE.Group;
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    accentLight: THREE.PointLight;
    shadowMaterial: THREE.ShadowMaterial;
    gridMaterial: THREE.MeshBasicMaterial;
    pmremGenerator: THREE.PMREMGenerator;
    envRT: THREE.WebGLRenderTarget;
};

export function createStudioScene(opts: StudioSceneOptions): StudioSceneHandle | null {
    let renderer: THREE.WebGLRenderer;
    try {
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: opts.powerPreference ?? "default" });
    } catch {
        return null;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxPixelRatio ?? 1.75));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    opts.container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = opts.isDark ? 0.62 : 0.92;
    roomEnv.dispose();

    const width = opts.container.clientWidth || 1;
    const height = opts.container.clientHeight || 1;
    const camera = new THREE.PerspectiveCamera(opts.fov, width / height, 0.1, 60);
    camera.position.set(...opts.cameraPos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.minPolarAngle = opts.minPolarAngle ?? Math.PI / 4.2;
    controls.maxPolarAngle = opts.maxPolarAngle ?? Math.PI / 2.02;
    if (opts.controlsTarget) controls.target.set(...opts.controlsTarget);
    controls.update();

    const shadowExtent = opts.shadowExtent ?? 3.6;
    const keyLight = new THREE.DirectionalLight(0xfffaf2, opts.isDark ? 2.15 : 2.35);
    keyLight.position.set(4.5, 7.2, 5.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -shadowExtent;
    keyLight.shadow.camera.right = shadowExtent;
    keyLight.shadow.camera.top = shadowExtent;
    keyLight.shadow.camera.bottom = -shadowExtent;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(opts.isDark ? 0xf59e0b : 0xd94e1f, opts.isDark ? 1.85 : 0.9);
    rimLight.position.set(-4.8, 2.8, -3.4);
    scene.add(rimLight);

    const accentLight = new THREE.PointLight(opts.isDark ? 0x10b981 : 0x059669, opts.isDark ? 2.2 : 1.05, 11);
    accentLight.position.set(2.6, -0.4, 3.0);
    scene.add(accentLight);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const shadowMaterial = new THREE.ShadowMaterial({ opacity: opts.isDark ? 0.45 : 0.16 });
    const shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), shadowMaterial);
    shadowCatcher.rotation.x = -Math.PI / 2;
    shadowCatcher.position.y = opts.floorY + 0.005;
    shadowCatcher.receiveShadow = true;
    stageGroup.add(shadowCatcher);

    const gridSize = opts.gridSize ?? 11.5;
    const gridMaterial = new THREE.MeshBasicMaterial({
        map: createArchitecturalGridTexture(opts.isDark), transparent: true, opacity: opts.isDark ? 0.58 : 0.7, depthWrite: false,
    });
    const gridPlane = new THREE.Mesh(new THREE.PlaneGeometry(gridSize, gridSize), gridMaterial);
    gridPlane.rotation.x = -Math.PI / 2;
    gridPlane.position.y = opts.floorY;
    stageGroup.add(gridPlane);

    return {
        renderer, scene, camera, controls, stageGroup,
        keyLight, rimLight, accentLight, shadowMaterial, gridMaterial, pmremGenerator, envRT,
    };
}

export function syncStudioTheme(studio: StudioSceneHandle, isDark: boolean) {
    studio.scene.environmentIntensity = isDark ? 0.62 : 0.92;
    studio.keyLight.intensity = isDark ? 2.15 : 2.35;
    studio.rimLight.color.setHex(isDark ? 0xf59e0b : 0xd94e1f);
    studio.rimLight.intensity = isDark ? 1.85 : 0.9;
    studio.accentLight.color.setHex(isDark ? 0x10b981 : 0x059669);
    studio.accentLight.intensity = isDark ? 2.2 : 1.05;
    studio.shadowMaterial.opacity = isDark ? 0.45 : 0.16;

    const prevGrid = studio.gridMaterial.map;
    studio.gridMaterial.map = createArchitecturalGridTexture(isDark);
    studio.gridMaterial.opacity = isDark ? 0.58 : 0.7;
    studio.gridMaterial.needsUpdate = true;
    if (prevGrid) prevGrid.dispose();
}

export function disposeObjectTree(root: THREE.Object3D) {
    root.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((mat) => {
            if ("map" in mat && mat.map instanceof THREE.Texture) mat.map.dispose();
            mat.dispose();
        });
    });
}

export function disposeStudioScene(studio: StudioSceneHandle, container: HTMLDivElement) {
    studio.controls.dispose();
    disposeObjectTree(studio.scene);
    studio.envRT.dispose();
    studio.pmremGenerator.dispose();
    studio.renderer.dispose();
    if (studio.renderer.domElement.parentNode === container) container.removeChild(studio.renderer.domElement);
}
