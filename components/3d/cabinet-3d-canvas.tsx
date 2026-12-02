"use client";

import { Cabinet2DFallback } from "@/components/3d/cabinet-2d-fallback";
import { useCabinetScene } from "@/hooks/use-cabinet-scene";
import { cn } from "@/lib/utils";
import type { Cabinet3DCanvasProps } from "@/types/reactbits";

export function Cabinet3DCanvas(props: Cabinet3DCanvasProps) {
    const { drawers, activeDrawerId, onSelectDrawer, isPaperRaised = false, className = "" } = props;
    const { containerRef, webglSupported, modelReady, hoveredHud } = useCabinetScene(props);

    if (!webglSupported) {
        return <Cabinet2DFallback drawers={drawers} activeDrawerId={activeDrawerId} onSelectDrawer={onSelectDrawer} className={className} />;
    }

    return (
        <div className={cn("relative h-full w-full", className)}>
            <div ref={containerRef} className="h-full w-full" />
            {!modelReady && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-[18%]">
                    <span className="font-mono text-xs text-muted-foreground">memuat tampilan 3d...</span>
                </div>
            )}
            {hoveredHud && (
                <div
                    className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full border border-border bg-background/95 px-3 py-1.5 font-mono text-[11px] text-foreground backdrop-blur-sm"
                    style={{ left: `${hoveredHud.x}px`, top: `${hoveredHud.y}px`, borderLeftWidth: "3px", borderLeftColor: hoveredHud.drawer.ledColor }}
                >
                    <div className="flex items-center gap-2 whitespace-nowrap">
                        {hoveredHud.isPaper ? (
                            <>
                                <span className="font-semibold">Kertas Kode</span>
                                <span className="text-muted-foreground">· {isPaperRaised ? "klik turunkan" : "klik lihat kode"}</span>
                            </>
                        ) : (
                            <>
                                <span className="text-muted-foreground">{hoveredHud.drawer.indexCode}</span>
                                <span className="font-semibold">{hoveredHud.drawer.label}</span>
                                {typeof hoveredHud.drawer.count === "number" && (
                                    <span className="text-muted-foreground">({hoveredHud.drawer.count})</span>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
