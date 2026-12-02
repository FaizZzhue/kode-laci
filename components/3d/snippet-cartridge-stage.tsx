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
                    memuat tampilan 3d...
                </span>
            </div>
        ),
    }
);

// Client boundary so Server Components (e.g. /s/[slug]) can render the 3D cartridge without going client-only.
export function SnippetCartridgeStage(props: SpatialArtifactCanvasProps) {
    return <SpatialArtifactCanvas {...props} />;
}
