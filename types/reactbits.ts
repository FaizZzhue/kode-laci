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
};

export type DrawerCountMode = "language" | "visibility";

export type CabinetStageLayout = "hero" | "vault";

export type Cabinet3DCanvasProps = {
    drawers: readonly CabinetDrawerConfig[];
    activeDrawerId: string | null;
    onSelectDrawer: (id: string) => void;
    layout?: CabinetStageLayout;
    className?: string;
};
