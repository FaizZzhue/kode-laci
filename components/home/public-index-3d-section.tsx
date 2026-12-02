"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Layers, Loader2, Orbit, Sparkles, X } from "lucide-react";
import { PublicSnippetInspector } from "@/components/home/public-snippet-inspector";
import { Button } from "@/components/ui/button";
import { SUPPORTED_LANGUAGES } from "@/constants/languages";
import { cn, getLanguageLabel } from "@/lib/utils";
import type { PublicIndex3DSectionProps } from "@/types/components";
import type { PublicRackItem, PublicStageMode } from "@/types/reactbits";

const PublicIndexRackCanvas = dynamic(
    () => import("@/components/3d/public-index-rack-canvas").then((mod) => mod.PublicIndexRackCanvas),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-full w-full items-center justify-center">
                <span className="font-mono text-xs text-muted-foreground">memuat tampilan 3d...</span>
            </div>
        ),
    }
);

export function PublicIndex3DSection(props: PublicIndex3DSectionProps) {
    const {
        snippets, meta, isLoading, error, debouncedQuery, language, tag, page, hasFilters,
        onLanguageChange, onTagSelect, onClearTag, onResetFilters, onPageChange, onRefetch,
    } = props;

    const [mode, setMode] = useState<PublicStageMode>("slider");
    const [sliderIndex, setSliderIndex] = useState(0);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const safeSliderIndex = snippets.length > 0 ? ((sliderIndex % snippets.length) + snippets.length) % snippets.length : 0;
    const selectedSnippet = useMemo(() => snippets.find((item) => item.id === selectedId) ?? null, [snippets, selectedId]);
    const activeSliderSnippet = snippets[safeSliderIndex] ?? null;

    const rackItems = useMemo<PublicRackItem[]>(
        () => snippets.map((s) => ({
            id: s.id, title: s.title, language: s.language, slug: s.slug,
            authorUsername: s.author?.username ?? null, isPublic: s.is_public,
        })),
        [snippets]
    );

    const stepSlider = useCallback((direction: -1 | 1) => {
        if (snippets.length === 0) return;
        const nextIdx = (safeSliderIndex + direction + snippets.length) % snippets.length;
        setSliderIndex(nextIdx);
        if (selectedSnippet) setSelectedId(snippets[nextIdx].id);
    }, [safeSliderIndex, selectedSnippet, snippets]);

    function handleSelect3DObject(item: PublicRackItem | null) {
        if (!item) { setSelectedId(null); return; }
        const idx = snippets.findIndex((s) => s.id === item.id);
        if (idx >= 0) {
            setSliderIndex(idx);
            setSelectedId((curr) => (curr === item.id ? null : item.id));
        }
    }

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return;
            if (event.key === "Escape" && selectedId) setSelectedId(null);
            else if (event.key === "ArrowLeft" && selectedId) { event.preventDefault(); stepSlider(-1); }
            else if (event.key === "ArrowRight" && selectedId) { event.preventDefault(); stepSlider(1); }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedId, stepSlider]);

    return (
        <section id="explore" className="relative overflow-hidden bg-transparent">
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
                                onClick={() => setMode("slider")}
                                className={cn("inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 transition-colors", mode === "slider" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
                            >
                                <Layers className="h-3.5 w-3.5" />
                                <span>Slider 3D</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setMode("orbit")}
                                className={cn("inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 transition-colors", mode === "orbit" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
                            >
                                <Orbit className="h-3.5 w-3.5" />
                                <span>Orbit Acak</span>
                            </button>
                        </div>

                        <select
                            value={language}
                            onChange={(e) => { setSelectedId(null); onLanguageChange(e.target.value); }}
                            aria-label="Filter bahasa laci publik"
                            className="h-9 rounded-md border border-input bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                        >
                            <option value="">Semua Bahasa</option>
                            {SUPPORTED_LANGUAGES.map((item) => (
                                <option key={item.value} value={item.value}>{item.label}</option>
                            ))}
                        </select>

                        {meta && <span className="font-mono text-xs text-muted-foreground">{meta.total} snippet</span>}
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
                            <button type="button" onClick={() => { setSelectedId(null); onLanguageChange(""); }} className="inline-flex items-center gap-1 rounded border border-primary/35 bg-primary/10 px-2.5 py-1 font-medium text-primary">
                                lang: {getLanguageLabel(language)}
                                <X className="h-3 w-3" />
                            </button>
                        )}
                        {tag && (
                            <button type="button" onClick={() => { setSelectedId(null); onClearTag(); }} className="inline-flex items-center gap-1 rounded border border-primary/35 bg-primary/10 px-2.5 py-1 font-medium text-primary">
                                #{tag}
                                <X className="h-3 w-3" />
                            </button>
                        )}
                        <Button type="button" variant="ghost" size="xs" onClick={() => { setSelectedId(null); onResetFilters(); }}>
                            Reset Filter
                        </Button>
                    </div>
                )}
            </div>

            <div className="relative h-[500px] w-full sm:h-[560px] lg:h-[620px]">
                <div className="h-full w-full [mask-image:linear-gradient(to_bottom,transparent_0%,black_6%,black_94%,transparent_100%)]">
                    <PublicIndexRackCanvas
                        items={rackItems}
                        selectedItemId={selectedSnippet?.id ?? null}
                        mode={mode}
                        sliderIndex={safeSliderIndex}
                        onSelectItem={handleSelect3DObject}
                        isLoading={isLoading}
                    />
                </div>

                {isLoading && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-6 z-20 flex justify-center">
                        <div className="inline-flex items-center gap-2 rounded-md border border-border bg-background/90 px-3.5 py-2 font-mono text-xs text-muted-foreground backdrop-blur-sm">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            <span>memuat snippet publik...</span>
                        </div>
                    </div>
                )}

                {!isLoading && error && (
                    <div className="absolute inset-x-0 bottom-6 z-20 flex justify-center px-gutter">
                        <div className="flex flex-wrap items-center gap-3 rounded-md border border-destructive/40 bg-background/95 px-4 py-2.5 text-xs text-destructive backdrop-blur-sm">
                            <span>{error}</span>
                            <Button type="button" variant="outline" size="xs" onClick={onRefetch}>Coba Lagi</Button>
                        </div>
                    </div>
                )}

                {!isLoading && !error && snippets.length === 0 && (
                    <div className="absolute inset-x-0 bottom-6 z-20 flex justify-center px-gutter">
                        <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-background/95 px-4 py-2.5 text-xs text-muted-foreground backdrop-blur-sm">
                            <span>{hasFilters ? "Tidak ada snippet publik yang cocok dengan filter." : "Belum ada snippet publik."}</span>
                            {hasFilters ? (
                                <Button type="button" variant="outline" size="xs" onClick={onResetFilters}>Reset Filter</Button>
                            ) : (
                                <Button asChild size="xs"><Link href="/snippets/new">Tulis Snippet</Link></Button>
                            )}
                        </div>
                    </div>
                )}

                {/* Slide-in code inspector when a 3D snippet artifact is picked up */}
                <PublicSnippetInspector
                    snippet={selectedSnippet}
                    currentIndex={safeSliderIndex}
                    totalCount={snippets.length}
                    onStep={stepSlider}
                    onTagSelect={(slug) => { setSelectedId(null); onTagSelect(slug); }}
                    onClose={() => setSelectedId(null)}
                />
            </div>

            {snippets.length > 0 && (
                <div className="mx-auto max-w-container-max px-gutter py-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                            <Button type="button" variant="outline" size="icon-sm" onClick={() => stepSlider(-1)} disabled={snippets.length <= 1} aria-label="Geser slider ke kiri">
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button type="button" variant="outline" size="icon-sm" onClick={() => stepSlider(1)} disabled={snippets.length <= 1} aria-label="Geser slider ke kanan">
                                <ChevronRight className="h-4 w-4" />
                            </Button>

                            {activeSliderSnippet && (
                                <Button
                                    type="button"
                                    variant={selectedSnippet ? "secondary" : "default"}
                                    size="sm"
                                    onClick={() => setSelectedId((curr) => (curr === activeSliderSnippet.id ? null : activeSliderSnippet.id))}
                                    className="font-mono text-xs"
                                >
                                    <Sparkles className="h-3.5 w-3.5" />
                                    <span>
                                        {selectedSnippet
                                            ? "Kembalikan"
                                            : `Lihat: ${activeSliderSnippet.title.length > 26 ? `${activeSliderSnippet.title.slice(0, 25)}…` : activeSliderSnippet.title}`}
                                    </span>
                                </Button>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                            {snippets.map((snippet, idx) => {
                                const isFocused = idx === safeSliderIndex;
                                const isPicked = selectedId === snippet.id;
                                return (
                                    <button
                                        key={snippet.id}
                                        type="button"
                                        onClick={() => { setSliderIndex(idx); setSelectedId(snippet.id); }}
                                        title={`${snippet.title} (${getLanguageLabel(snippet.language)})`}
                                        className={cn(
                                            "inline-flex items-center gap-1.5 rounded border px-2 py-1 transition-colors",
                                            isPicked
                                                ? "border-primary bg-primary text-primary-foreground"
                                                : isFocused
                                                  ? "border-foreground bg-foreground text-background"
                                                  : "border-border bg-card text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                                        )}
                                    >
                                        <span>{String(idx + 1).padStart(2, "0")}</span>
                                        <span className="hidden max-w-24 truncate sm:inline">{snippet.title}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {meta && meta.totalPages > 1 && (
                        <div className="mt-4 flex items-center justify-center gap-3 border-t border-border/60 pt-4 font-mono">
                            <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => { setSelectedId(null); setSliderIndex(0); onPageChange(Math.max(1, page - 1)); }}>
                                Halaman Sebelumnya
                            </Button>
                            <span className="text-xs text-muted-foreground">{meta.page} / {meta.totalPages}</span>
                            <Button type="button" variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => { setSelectedId(null); setSliderIndex(0); onPageChange(page + 1); }}>
                                Halaman Berikutnya
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
