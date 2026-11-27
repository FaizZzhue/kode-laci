import type { CabinetDrawerConfig, CabinetDrawerNodeName, DrawerSampleId } from "@/types/reactbits";

export const DEFAULT_DECRYPT_CHARS =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789/<>[]{}#*";

export const FOLDER_PAPER_OFFSETS = [
    { x: -16, y: -12, rotate: -9 },
    { x: 0, y: -18, rotate: 0 },
    { x: 16, y: -12, rotate: 9 },
] as const;

export const DOCK_SPRING_CONFIG = {
    mass: 0.1,
    stiffness: 180,
    damping: 14,
} as const;

export const TILTED_CARD_SPRING = {
    damping: 24,
    stiffness: 200,
    mass: 0.75,
} as const;

export const CABINET_GLB_PATH = "/models/kodelaci-cabinet.glb";

export const DRAWER_NODE_MAP: Record<DrawerSampleId, CabinetDrawerNodeName> = {
    ts: "drawer_ts",
    sql: "drawer_sql",
    py: "drawer_py",
};

export const CABINET_DRAWER_SLOTS: readonly { nodeName: CabinetDrawerNodeName; y: number; defaultLed: number }[] = [
    { nodeName: "drawer_ts", y: 0.64, defaultLed: 0x10b981 },
    { nodeName: "drawer_sql", y: 0.0, defaultLed: 0xd94e1f },
    { nodeName: "drawer_py", y: -0.64, defaultLed: 0xf59e0b },
];

export const HERO_CABINET_DRAWERS: readonly CabinetDrawerConfig[] = [
    {
        id: "typescript",
        nodeName: "drawer_ts",
        label: "TypeScript & React",
        badge: "TS",
        ledColor: "#d94e1f",
    },
    {
        id: "sql",
        nodeName: "drawer_sql",
        label: "PostgreSQL & SQL",
        badge: "SQL",
        ledColor: "#10b981",
    },
    {
        id: "python",
        nodeName: "drawer_py",
        label: "Python & Scripting",
        badge: "PY",
        ledColor: "#f59e0b",
    },
];

export const DASHBOARD_CABINET_DRAWERS: readonly CabinetDrawerConfig[] = [
    {
        id: "all",
        nodeName: "drawer_ts",
        label: "All Snippets",
        badge: "ALL",
        ledColor: "#d94e1f",
    },
    {
        id: "public",
        nodeName: "drawer_sql",
        label: "Public Shared",
        badge: "PUB",
        ledColor: "#10b981",
    },
    {
        id: "private",
        nodeName: "drawer_py",
        label: "Private Vault",
        badge: "PVT",
        ledColor: "#f59e0b",
    },
];

export const DRAWER_OPEN_Z = 0.74;
export const DRAWER_PEEK_Z = 0.18;

export const LIGHT_RAYS_VERTEX_SHADER = `
varying vec2 vUv;
void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
}
`;

export const LIGHT_RAYS_FRAGMENT_SHADER = `
precision highp float;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uOrigin;
uniform vec2 uMouse;
uniform vec3 uColor;
uniform float uSpread;
uniform float uRayLength;
uniform float uMouseInfluence;
uniform float uIntensity;
varying vec2 vUv;

float rayStrength(vec2 raySource, vec2 rayDir, vec2 coord, float seedA, float seedB, float speed) {
    vec2 sourceToCoord = coord - raySource;
    float dist = length(sourceToCoord);
    vec2 dir = normalize(sourceToCoord + 0.0001);
    float cosAngle = dot(dir, rayDir);

    float spreadFactor = pow(max(cosAngle, 0.0), 1.0 / max(uSpread, 0.05));
    float maxDist = max(uResolution.x, uResolution.y) * uRayLength;
    float lengthFalloff = clamp((maxDist - dist) / maxDist, 0.0, 1.0);
    float pulse = 0.58 + 0.42 * sin(cosAngle * seedA + uTime * speed + seedB);
    return clamp(spreadFactor * lengthFalloff * pulse, 0.0, 1.0);
}

void main() {
    vec2 fragCoord = vUv * uResolution;
    vec2 rayOrigin = uOrigin * uResolution;
    vec2 baseDir = normalize(vec2(0.0, -1.0) + (uMouse - 0.5) * uMouseInfluence);

    float ray1 = rayStrength(rayOrigin, baseDir, fragCoord, 28.0, 1.1, 1.15);
    float ray2 = rayStrength(rayOrigin, normalize(baseDir + vec2(0.18, 0.0)), fragCoord, 19.0, 2.7, 0.85);
    float ray3 = rayStrength(rayOrigin, normalize(baseDir - vec2(0.18, 0.0)), fragCoord, 23.0, 4.3, 1.05);

    float raw = (ray1 * 0.48 + ray2 * 0.32 + ray3 * 0.32) * uIntensity;
    float edgeFade = smoothstep(0.0, 0.28, vUv.y);
    gl_FragColor = vec4(uColor * raw, raw * edgeFade);
}
`;
