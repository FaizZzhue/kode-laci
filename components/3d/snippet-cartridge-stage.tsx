"use client";

import dynamic from "next/dynamic";
import type { SpatialArtifactCanvasProps } from "@/types/reactbits";

const SpatialArtifactCanvas = dynamic(
    () =>
        import("@/components/3d/spatial-artifact-canvas").then(
            (mod) => mod.SpatialArtifactCanvas
        ),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-full w-full items-center justify-center lg:justify-end lg:pr-[18%]">
                <span className="font-mono text-xs text-muted-foreground">
                    memuat instrumen 3d...
                </span>
            </div>
        ),
    }
);

/**
 * Client boundary wrapper allowing Server Components (such as /s/[slug]) to embed
 * the frameless 3D Code Cartridge without converting the entire route to a Client Component.
 */
export function SnippetCartridgeStage(props: SpatialArtifactCanvasProps) {
    return <SpatialArtifactCanvas {...props} />;
}
