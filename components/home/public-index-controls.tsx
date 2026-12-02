"use client";

import { ChevronLeft, ChevronRight, Pause, Play, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn, getLanguageLabel } from "@/lib/utils";
import type { PublicIndexControlsProps } from "@/types/components";

export function PublicIndexControls(props: PublicIndexControlsProps) {
    const {
        snippets, meta, mode, isAutoPlaying, page, safeSliderIndex, selectedId,
        onStep, onToggleAutoPlay, onToggleSelected, onPickIndex, onPageChange,
    } = props;
    if (snippets.length === 0) return null;

    const activeSliderSnippet = snippets[safeSliderIndex] ?? null;
    const isSelected = Boolean(selectedId);

    return (
        <div className="mx-auto max-w-container-max px-gutter py-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="outline" size="icon-sm" onClick={() => onStep(-1)} disabled={snippets.length <= 1} aria-label="Geser slider ke kiri">
                        <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="outline" size="icon-sm" onClick={() => onStep(1)} disabled={snippets.length <= 1} aria-label="Geser slider ke kanan">
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                    {mode === "slider" && snippets.length > 1 && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={onToggleAutoPlay}
                            aria-label={isAutoPlaying ? "Jeda animasi slider" : "Putar animasi slider"}
                            className="font-mono text-xs"
                        >
                            {isAutoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                            <span>{isAutoPlaying ? "Jeda" : "Putar"}</span>
                        </Button>
                    )}

                    {activeSliderSnippet && (
                        <Button
                            type="button"
                            variant={isSelected ? "secondary" : "default"}
                            size="sm"
                            onClick={() => onToggleSelected(activeSliderSnippet.id)}
                            className="font-mono text-xs"
                        >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>
                                {isSelected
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
                                onClick={() => onPickIndex(idx, snippet.id)}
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
                    <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => onPageChange(Math.max(1, page - 1))}>
                        Halaman Sebelumnya
                    </Button>
                    <span className="text-xs text-muted-foreground">{meta.page} / {meta.totalPages}</span>
                    <Button type="button" variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => onPageChange(page + 1)}>
                        Halaman Berikutnya
                    </Button>
                </div>
            )}
        </div>
    );
}
