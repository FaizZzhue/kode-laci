"use client";

import { useSpatialArtifactScene } from "@/hooks/use-spatial-artifact-scene";
import { cn } from "@/lib/utils";
import type { SpatialArtifactCanvasProps } from "@/types/reactbits";

export function SpatialArtifactCanvas(props: SpatialArtifactCanvasProps) {
    const { className = "" } = props;
    const { containerRef, webglSupported } = useSpatialArtifactScene(props);

    if (!webglSupported) return null;

    return (
        <div className={cn("relative h-full w-full", className)}>
            <div ref={containerRef} className="h-full w-full" />
        </div>
    );
}
