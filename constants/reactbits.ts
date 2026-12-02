import type {
    AnatomyModuleConfig,
    CabinetDrawerConfig,
    CabinetDrawerNodeName,
    CartridgeArtifactMeta,
    PublicRackItem,
} from "@/types/reactbits";

export const CABINET_GLB_PATH = "/models/kodelaci-cabinet.glb";

export const CABINET_DRAWER_SLOTS: readonly {
    nodeName: CabinetDrawerNodeName;
    y: number;
    defaultLed: number;
}[] = [
    { nodeName: "drawer_ts", y: 0.7, defaultLed: 0xd94e1f },
    { nodeName: "drawer_sql", y: 0.0, defaultLed: 0x10b981 },
    { nodeName: "drawer_py", y: -0.7, defaultLed: 0xf59e0b },
];

export const HERO_CABINET_DRAWERS: readonly CabinetDrawerConfig[] = [
    {
        id: "typescript",
        indexCode: "01",
        nodeName: "drawer_ts",
        label: "TypeScript & React",
        shortTitle: "TYPESCRIPT",
        badge: "TS",
        ledColor: "#d94e1f",
    },
    {
        id: "sql",
        indexCode: "02",
        nodeName: "drawer_sql",
        label: "PostgreSQL & SQL",
        shortTitle: "SQL / PG",
        badge: "SQL",
        ledColor: "#10b981",
    },
    {
        id: "python",
        indexCode: "03",
        nodeName: "drawer_py",
        label: "Python & Scripting",
        shortTitle: "PYTHON",
        badge: "PY",
        ledColor: "#f59e0b",
    },
];

export const DASHBOARD_CABINET_DRAWERS: readonly CabinetDrawerConfig[] = [
    {
        id: "all",
        indexCode: "01",
        nodeName: "drawer_ts",
        label: "Semua Snippet",
        shortTitle: "ALL VAULT",
        badge: "ALL",
        ledColor: "#d94e1f",
    },
    {
        id: "public",
        indexCode: "02",
        nodeName: "drawer_sql",
        label: "Publik (/s/)",
        shortTitle: "PUBLIC /S/",
        badge: "PUB",
        ledColor: "#10b981",
    },
    {
        id: "private",
        indexCode: "03",
        nodeName: "drawer_py",
        label: "Draft Private",
        shortTitle: "PRIVATE",
        badge: "PVT",
        ledColor: "#f59e0b",
    },
];

export const SYSTEM_ANATOMY_MODULES: readonly AnatomyModuleConfig[] = [
    {
        id: "fts",
        indexCode: "01",
        title: "Pencarian Parsial Full-Text",
        shortLabel: "FTS PREFIX INDEX",
        description:
            "Ketik potongan kata seperti reac atau deb — indeks PostgreSQL tsvector, substring judul/kode, dan tag bekerja serentak.",
        endpoint: "GET /api/public/snippets?q=reac",
        ledColor: "#d94e1f",
    },
    {
        id: "vault",
        indexCode: "02",
        title: "Laci Private & Tautan /s/slug",
        shortLabel: "VAULT & SLUG ROUTER",
        description:
            "Simpan kode sensitif sebagai draft private tanpa slug, atau terbitkan instan dengan URL unik /s/slug dan highlight Shiki.",
        endpoint: "GET /api/public/s/[slug]",
        ledColor: "#10b981",
    },
    {
        id: "fork",
        indexCode: "03",
        title: "Fork Sekali Klik ke Draft Pribadi",
        shortLabel: "FORK ENGINE",
        description:
            "Salin snippet publik milik developer lain beserta seluruh tag-nya menjadi draft private di laci Anda tanpa mengubah sumber asli.",
        endpoint: "POST /api/snippets/[id]/fork",
        ledColor: "#f59e0b",
    },
];

export const DRAWER_OPEN_Z = 0.96;
export const DRAWER_PEEK_Z = 0.24;
export const DRAWER_CARDS_LIFT_Y = 0.13;
export const DRAWER_CARDS_RAISED_Y = 0.62;
export const DRAWER_CARDS_RAISED_Z = 0.24;

export const SNIPPET_CARD_SPRING = {
    stiffness: 260,
    damping: 26,
    mass: 0.7,
} as const;

export const DEFAULT_CARTRIDGE_META: CartridgeArtifactMeta = {
    title: "KodeLaci Snippet",
    language: "TypeScript",
    slugLabel: "draft private",
    isPublic: false,
};

export const PUBLIC_RACK_STANDBY_ITEMS: readonly PublicRackItem[] = [
    {
        id: "__standby_1",
        title: "Indeks Publik Siap",
        language: "typescript",
        slug: null,
        authorUsername: null,
        isPublic: true,
    },
    {
        id: "__standby_2",
        title: "Pencarian FTS Aktif",
        language: "sql",
        slug: null,
        authorUsername: null,
        isPublic: true,
    },
    {
        id: "__standby_3",
        title: "Bagikan via /s/slug",
        language: "python",
        slug: null,
        authorUsername: null,
        isPublic: true,
    },
];
