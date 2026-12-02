"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { PublicIndexControls } from "@/components/home/public-index-controls";
import { PublicIndexHeader } from "@/components/home/public-index-header";
import { PublicSnippetInspector } from "@/components/home/public-snippet-inspector";
import { Button } from "@/components/ui/button";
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
    const [isAutoPlaying, setIsAutoPlaying] = useState(true);
    const [isStageHovered, setIsStageHovered] = useState(false);

    const safeSliderIndex = snippets.length > 0 ? ((sliderIndex % snippets.length) + snippets.length) % snippets.length : 0;
    const selectedSnippet = useMemo(() => snippets.find((item) => item.id === selectedId) ?? null, [snippets, selectedId]);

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
        if (mode !== "slider" || !isAutoPlaying || isStageHovered || selectedId || isLoading || snippets.length <= 1) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const timer = window.setInterval(() => {
            setSliderIndex((prev) => (prev + 1) % snippets.length);
        }, 3200);
        return () => window.clearInterval(timer);
    }, [mode, isAutoPlaying, isStageHovered, selectedId, isLoading, snippets.length]);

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
            <PublicIndexHeader
                mode={mode}
                language={language}
                tag={tag}
                debouncedQuery={debouncedQuery}
                hasFilters={hasFilters}
                totalCount={meta?.total}
                onModeChange={setMode}
                onLanguageChange={(next) => { setSelectedId(null); onLanguageChange(next); }}
                onClearTag={() => { setSelectedId(null); onClearTag(); }}
                onResetFilters={() => { setSelectedId(null); onResetFilters(); }}
            />

            <div
                onPointerEnter={() => setIsStageHovered(true)}
                onPointerLeave={() => setIsStageHovered(false)}
                className="relative h-[500px] w-full sm:h-[560px] lg:h-[620px]"
            >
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

            <PublicIndexControls
                snippets={snippets}
                meta={meta}
                mode={mode}
                isAutoPlaying={isAutoPlaying}
                page={page}
                safeSliderIndex={safeSliderIndex}
                selectedId={selectedId}
                onStep={stepSlider}
                onToggleAutoPlay={() => setIsAutoPlaying((prev) => !prev)}
                onToggleSelected={(id) => setSelectedId((curr) => (curr === id ? null : id))}
                onPickIndex={(idx, id) => { setSliderIndex(idx); setSelectedId(id); }}
                onPageChange={(nextPage) => { setSelectedId(null); setSliderIndex(0); onPageChange(nextPage); }}
            />
        </section>
    );
}
