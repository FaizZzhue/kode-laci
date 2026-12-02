"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { SYSTEM_ANATOMY_MODULES } from "@/constants/reactbits";
import { cn } from "@/lib/utils";
import type { AnatomyModuleId } from "@/types/reactbits";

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
                    memuat arsitektur 3d...
                </span>
            </div>
        ),
    }
);

/**
 * Frameless 3D System Anatomy section on the landing page.
 * Clicking any module row or its matching 3D layer slides that module forward along the guide rods.
 */
export function SystemAnatomySection() {
    const [activeModuleId, setActiveModuleId] = useState<AnatomyModuleId>("fts");

    return (
        <section
            id="arsitektur"
            className="relative overflow-hidden border-t border-border"
        >
            {/* Open frameless 3D canvas spanning full section width on desktop */}
            <div className="h-[320px] w-full sm:h-[360px] lg:absolute lg:inset-0 lg:h-full">
                <SpatialArtifactCanvas
                    variant="anatomy"
                    align="right"
                    activeModuleId={activeModuleId}
                    onSelectModule={setActiveModuleId}
                />
            </div>

            <div className="pointer-events-none relative z-10 mx-auto max-w-container-max px-gutter py-12 lg:min-h-[540px] lg:py-16">
                <div className="pointer-events-auto max-w-lg space-y-6">
                    <div>
                        <span className="font-mono text-[11px] font-medium uppercase tracking-widest text-primary">
                            ARSITEKTUR SISTEM
                        </span>
                        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                            Tiga modul inti di balik setiap laci kode.
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                            Pilih modul di bawah atau klik langsung lapisannya pada rakitan 3D
                            untuk melihat alur kerja nyata KodeLaci.
                        </p>
                    </div>

                    <div className="divide-y divide-border border-y border-border">
                        {SYSTEM_ANATOMY_MODULES.map((mod) => {
                            const isActive = activeModuleId === mod.id;
                            return (
                                <button
                                    key={mod.id}
                                    type="button"
                                    onClick={() => setActiveModuleId(mod.id)}
                                    className={cn(
                                        "group flex w-full flex-col gap-2 border-l-2 py-4 pl-4 text-left transition-colors",
                                        isActive
                                            ? "bg-background/75 backdrop-blur-xs"
                                            : "border-transparent hover:bg-background/45"
                                    )}
                                    style={{
                                        borderLeftColor: isActive ? mod.ledColor : "transparent",
                                    }}
                                >
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-2.5">
                                            <span className="font-mono text-xs text-muted-foreground">
                                                {mod.indexCode}
                                            </span>
                                            <span className="font-display text-sm font-semibold text-foreground sm:text-base">
                                                {mod.title}
                                            </span>
                                        </div>
                                        <span
                                            aria-hidden="true"
                                            className="h-2 w-2 rounded-full transition-transform group-hover:scale-125"
                                            style={{
                                                backgroundColor: mod.ledColor,
                                                opacity: isActive ? 1 : 0.45,
                                            }}
                                        />
                                    </div>

                                    <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                                        {mod.description}
                                    </p>

                                    <span className="font-mono text-[11px] text-foreground/80">
                                        {mod.endpoint}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
}
