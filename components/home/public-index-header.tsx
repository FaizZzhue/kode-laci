"use client";

import { Layers, Orbit, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SUPPORTED_LANGUAGES } from "@/constants/languages";
import { cn, getLanguageLabel } from "@/lib/utils";
import type { PublicIndexHeaderProps } from "@/types/components";

export function PublicIndexHeader(props: PublicIndexHeaderProps) {
    const {
        mode, language, tag, debouncedQuery, hasFilters, totalCount,
        onModeChange, onLanguageChange, onClearTag, onResetFilters,
    } = props;

    return (
        <div className="mx-auto max-w-container-max px-gutter pt-14 pb-4 sm:pt-20">
            <div className="flex flex-col gap-5 pb-4 lg:flex-row lg:items-end lg:justify-between">
                <div className="space-y-1.5">
                    <span className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-widest text-primary">
                        <span className="h-1.5 w-1.5 rounded-full bg-led-public" />
                        INDEKS PUBLIK
                    </span>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                        Koleksi Snippet Komunitas
                    </h2>
                    {/* <p className="max-w-xl text-sm text-muted-foreground">
                        Pilih mode Slider 3D atau Orbit Acak, lalu klik objek 3D untuk membaca kodenya.
                    </p> */}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <div role="group" aria-label="Mode tampilan 3D indeks publik" className="inline-flex rounded-md border border-border bg-surface/80 p-0.5 font-mono text-xs">
                        <button
                            type="button"
                            onClick={() => onModeChange("slider")}
                            className={cn("inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 transition-colors", mode === "slider" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
                        >
                            <Layers className="h-3.5 w-3.5" />
                            <span>Slider 3D</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => onModeChange("orbit")}
                            className={cn("inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 transition-colors", mode === "orbit" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
                        >
                            <Orbit className="h-3.5 w-3.5" />
                            <span>Orbit Acak</span>
                        </button>
                    </div>

                    <select
                        value={language}
                        onChange={(e) => onLanguageChange(e.target.value)}
                        aria-label="Filter bahasa laci publik"
                        className="h-9 rounded-md border border-input bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                    >
                        <option value="">Semua Bahasa</option>
                        {SUPPORTED_LANGUAGES.map((item) => (
                            <option key={item.value} value={item.value}>{item.label}</option>
                        ))}
                    </select>

                    {typeof totalCount === "number" && (
                        <span className="font-mono text-xs text-muted-foreground">{totalCount} snippet</span>
                    )}
                </div>
            </div>

            {hasFilters && (
                <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-xs">
                    {debouncedQuery && (
                        <span className="inline-flex items-center gap-1.5 rounded border border-border bg-card px-2.5 py-1 text-foreground">
                            q: &quot;{debouncedQuery}&quot;
                        </span>
                    )}
                    {language && (
                        <button type="button" onClick={() => onLanguageChange("")} className="inline-flex items-center gap-1 rounded border border-primary/35 bg-primary/10 px-2.5 py-1 font-medium text-primary">
                            lang: {getLanguageLabel(language)}
                            <X className="h-3 w-3" />
                        </button>
                    )}
                    {tag && (
                        <button type="button" onClick={onClearTag} className="inline-flex items-center gap-1 rounded border border-primary/35 bg-primary/10 px-2.5 py-1 font-medium text-primary">
                            #{tag}
                            <X className="h-3 w-3" />
                        </button>
                    )}
                    <Button type="button" variant="ghost" size="xs" onClick={onResetFilters}>
                        Reset Filter
                    </Button>
                </div>
            )}
        </div>
    );
}
