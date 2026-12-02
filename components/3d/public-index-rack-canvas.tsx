"use client";

import { usePublicRackScene } from "@/hooks/use-public-rack-scene";
import { cn, getLanguageLabel } from "@/lib/utils";
import type { PublicIndexRackCanvasProps } from "@/types/reactbits";

export function PublicIndexRackCanvas(props: PublicIndexRackCanvasProps) {
    const { className = "" } = props;
    const { containerRef, webglSupported, hoveredHud } = usePublicRackScene(props);

    if (!webglSupported) return null;

    return (
        <div className={cn("relative h-full w-full", className)}>
            <div ref={containerRef} className="h-full w-full" />
            {hoveredHud && (
                <div
                    className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full border border-border bg-background/95 px-3 py-1.5 font-mono text-[11px] text-foreground backdrop-blur-sm"
                    style={{ left: `${hoveredHud.x}px`, top: `${hoveredHud.y}px`, borderLeftWidth: "3px", borderLeftColor: "#10b981" }}
                >
                    <div className="flex items-center gap-2 whitespace-nowrap">
                        <span className="font-semibold">
                            {hoveredHud.item.title.length > 28 ? `${hoveredHud.item.title.slice(0, 27)}…` : hoveredHud.item.title}
                        </span>
                        <span className="text-muted-foreground">· {getLanguageLabel(hoveredHud.item.language)} · klik ambil</span>
                    </div>
                </div>
            )}
        </div>
    );
}
