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

export function SystemAnatomySection() {
    const [activeModuleId, setActiveModuleId] = useState<AnatomyModuleId>("fts");

    return (
        <section
            id="arsitektur"
            className="relative overflow-hidden bg-transparent"
        >
            <div className="h-[320px] w-full [mask-image:linear-gradient(to_bottom,transparent_0%,black_8%,black_92%,transparent_100%)] sm:h-[360px] lg:absolute lg:inset-0 lg:h-full">
                <SpatialArtifactCanvas
                    variant="anatomy"
                    align="right"
                    activeModuleId={activeModuleId}
                    onSelectModule={setActiveModuleId}
                />
            </div>

            <div className="pointer-events-none relative z-10 mx-auto max-w-container-max px-gutter py-16 lg:min-h-[560px] lg:py-20">
                <div className="pointer-events-auto max-w-lg space-y-6">
                    <div>
                        <span className="font-mono text-[11px] font-medium uppercase tracking-widest text-primary">
                            FITUR UTAMA
                        </span>
                        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                            Cara kerja KodeLaci
                        </h2>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                            Pilih modul di bawah atau klik lapisannya pada objek 3D untuk melihat alur setiap fitur.
                        </p>
                    </div>

                    <div className="space-y-1">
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
                                            ? "text-foreground"
                                            : "border-transparent opacity-75 hover:opacity-100"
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
