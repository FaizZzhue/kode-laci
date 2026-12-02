export type CabinetDrawerNodeName = "drawer_ts" | "drawer_sql" | "drawer_py";

export type CabinetDrawerConfig = {
    id: string;
    indexCode: string;
    nodeName: CabinetDrawerNodeName;
    label: string;
    shortTitle: string;
    badge: string;
    count?: number;
    ledColor: string;
};

export type HoveredDrawerHUD = {
    drawer: CabinetDrawerConfig;
    x: number;
    y: number;
    isPaper?: boolean;
};

export type DrawerCountMode = "language" | "visibility";

export type CabinetStageLayout = "hero" | "vault";

export type Cabinet3DCanvasProps = {
    drawers: readonly CabinetDrawerConfig[];
    activeDrawerId: string | null;
    onSelectDrawer: (id: string) => void;
    isPaperRaised?: boolean;
    onPaperClick?: (drawerId: string) => void;
    layout?: CabinetStageLayout;
    className?: string;
};

export type SpatialArtifactVariant = "cartridge" | "vault-lock" | "anatomy";

export type SpatialArtifactAlign = "right" | "left" | "center";

export type AnatomyModuleId = "fts" | "vault" | "fork";

export type AnatomyModuleConfig = {
    id: AnatomyModuleId;
    indexCode: string;
    title: string;
    shortLabel: string;
    description: string;
    endpoint: string;
    ledColor: string;
};

export type CartridgeArtifactMeta = {
    title: string;
    language: string;
    slugLabel: string;
    isPublic: boolean;
    subtitle?: string;
};

export type VaultLockMode = "login" | "register";

export type SpatialArtifactCanvasProps = {
    variant: SpatialArtifactVariant;
    align?: SpatialArtifactAlign;
    cartridgeMeta?: CartridgeArtifactMeta;
    vaultMode?: VaultLockMode;
    activeModuleId?: AnatomyModuleId;
    onSelectModule?: (id: AnatomyModuleId) => void;
    className?: string;
};

export type PublicStageMode = "slider" | "orbit";

export type PublicObjectShape = "cartridge" | "prism" | "monolith" | "octa";

export type PublicRackItem = {
    id: string;
    title: string;
    language: string;
    slug: string | null;
    authorUsername?: string | null;
    isPublic: boolean;
};

export type HoveredRackHUD = {
    item: PublicRackItem;
    x: number;
    y: number;
};

export type PublicIndexRackCanvasProps = {
    items: readonly PublicRackItem[];
    selectedItemId: string | null;
    mode: PublicStageMode;
    sliderIndex: number;
    onSelectItem?: (item: PublicRackItem | null) => void;
    isLoading?: boolean;
    className?: string;
};
