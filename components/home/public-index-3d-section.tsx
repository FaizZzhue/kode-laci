"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
    Calendar,
    ChevronLeft,
    ChevronRight,
    ExternalLink,
    GitFork,
    Layers,
    Loader2,
    Orbit,
    Sparkles,
    User as UserIcon,
    X,
} from "lucide-react";
import { CodeBlockClient } from "@/components/snippets/code-block-client";
import { ForkButton } from "@/components/snippets/fork-button";
import { ShareUrlButton } from "@/components/snippets/share-url-button";
import { Button } from "@/components/ui/button";
import { SUPPORTED_LANGUAGES } from "@/constants/languages";
import { cn, formatSnippetDate, getLanguageLabel } from "@/lib/utils";
import type { PublicIndex3DSectionProps } from "@/types/components";
import type { PublicRackItem, PublicStageMode } from "@/types/reactbits";

const PublicIndexRackCanvas = dynamic(
    () =>
        import("@/components/3d/public-index-rack-canvas").then(
            (mod) => mod.PublicIndexRackCanvas
        ),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-full w-full items-center justify-center">
                <span className="font-mono text-xs text-muted-foreground">
                    menyiapkan ruang 3d indeks publik...
                </span>
            </div>
        ),
    }
);

/**
 * Full-bleed 3D Public Snippet Explorer replacing static 2D cards with interactive
 * 3D Slider & Floating Orbit artifacts that can be clicked to pick up and inspect with Shiki.
 */
export function PublicIndex3DSection({
    snippets,
    meta,
    isLoading,
    error,
    debouncedQuery,
    language,
    tag,
    page,
    hasFilters,
    onLanguageChange,
    onTagSelect,
    onClearTag,
    onResetFilters,
    onPageChange,
    onRefetch,
}: PublicIndex3DSectionProps) {
    const [mode, setMode] = useState<PublicStageMode>("slider");
    const [sliderIndex, setSliderIndex] = useState(0);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    const safeSliderIndex =
        snippets.length > 0 ? ((sliderIndex % snippets.length) + snippets.length) % snippets.length : 0;

    const selectedSnippet = useMemo(
        () => snippets.find((item) => item.id === selectedId) ?? null,
        [snippets, selectedId]
    );

    const activeSliderSnippet = snippets[safeSliderIndex] ?? null;

    const rackItems = useMemo<PublicRackItem[]>(
        () =>
            snippets.map((snippet) => ({
                id: snippet.id,
                title: snippet.title,
                language: snippet.language,
                slug: snippet.slug,
                authorUsername: snippet.author?.username ?? null,
                isPublic: snippet.is_public,
            })),
        [snippets]
    );

    const stepSlider = useCallback(
        (direction: -1 | 1) => {
            if (snippets.length === 0) return;
            const nextIdx = (safeSliderIndex + direction + snippets.length) % snippets.length;
            setSliderIndex(nextIdx);
            if (selectedSnippet) {
                setSelectedId(snippets[nextIdx].id);
            }
        },
        [safeSliderIndex, selectedSnippet, snippets]
    );

    function handleSelect3DObject(item: PublicRackItem | null) {
        if (!item) {
            setSelectedId(null);
            return;
        }
        const idx = snippets.findIndex((s) => s.id === item.id);
        if (idx >= 0) {
            setSliderIndex(idx);
            setSelectedId((curr) => (curr === item.id ? null : item.id));
        }
    }

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            const target = event.target as HTMLElement | null;
            if (
                target &&
                (target.tagName === "INPUT" ||
                    target.tagName === "TEXTAREA" ||
                    target.tagName === "SELECT" ||
                    target.isContentEditable)
            ) {
                return;
            }

            if (event.key === "Escape" && selectedId) {
                setSelectedId(null);
            } else if (event.key === "ArrowLeft" && selectedId) {
                event.preventDefault();
                stepSlider(-1);
            } else if (event.key === "ArrowRight" && selectedId) {
                event.preventDefault();
                stepSlider(1);
            }
        }

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedId, stepSlider]);

    return (
        <section id="explore" className="relative overflow-hidden">
            {/* Clean frameless header controls */}
            <div className="mx-auto max-w-container-max px-gutter pt-12 pb-5 sm:pt-14">
                <div className="flex flex-col gap-5 border-b border-border pb-5 lg:flex-row lg:items-end lg:justify-between">
                    <div className="space-y-1.5">
                        <span className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-widest text-primary">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-led-public" />
                            INDEKS PUBLIK · 3D GALLERY
                        </span>
                        <h2 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                            Koleksi Snippet Komunitas
                        </h2>
                        <p className="max-w-xl text-sm text-muted-foreground">
                            Pilih mode <strong className="font-medium text-foreground">Slider 3D</strong>{" "}
                            atau <strong className="font-medium text-foreground">Orbit Acak</strong>,
                            lalu klik objek 3D mana saja untuk mengambil dan membaca kodenya secara jelas.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {/* Mode Switcher: Slider 3D vs Floating Orbit Constellation */}
                        <div
                            role="group"
                            aria-label="Mode tampilan 3D indeks publik"
                            className="inline-flex rounded-md border border-border bg-surface/80 p-0.5 font-mono text-xs"
                        >
                            <button
                                type="button"
                                onClick={() => setMode("slider")}
                                className={cn(
                                    "inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 transition-colors",
                                    mode === "slider"
                                        ? "bg-foreground text-background"
                                        : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                <Layers className="h-3.5 w-3.5" />
                                <span>Slider 3D</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setMode("orbit")}
                                className={cn(
                                    "inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 transition-colors",
                                    mode === "orbit"
                                        ? "bg-foreground text-background"
                                        : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                <Orbit className="h-3.5 w-3.5" />
                                <span>Orbit Acak</span>
                            </button>
                        </div>

                        <select
                            value={language}
                            onChange={(e) => {
                                setSelectedId(null);
                                onLanguageChange(e.target.value);
                            }}
                            aria-label="Filter bahasa laci publik"
                            className="h-9 rounded-md border border-input bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                        >
                            <option value="">Semua Bahasa</option>
                            {SUPPORTED_LANGUAGES.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.label}
                                </option>
                            ))}
                        </select>

                        {meta && (
                            <span className="font-mono text-xs text-muted-foreground">
                                {meta.total} objek
                            </span>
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
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedId(null);
                                    onLanguageChange("");
                                }}
                                className="inline-flex items-center gap-1 rounded border border-primary/35 bg-primary/10 px-2.5 py-1 font-medium text-primary"
                            >
                                lang: {getLanguageLabel(language)}
                                <X className="h-3 w-3" />
                            </button>
                        )}
                        {tag && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedId(null);
                                    onClearTag();
                                }}
                                className="inline-flex items-center gap-1 rounded border border-primary/35 bg-primary/10 px-2.5 py-1 font-medium text-primary"
                            >
                                #{tag}
                                <X className="h-3 w-3" />
                            </button>
                        )}
                        <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => {
                                setSelectedId(null);
                                onResetFilters();
                            }}
                        >
                            Reset Filter
                        </Button>
                    </div>
                )}
            </div>

            {/* Full-bleed open 3D Kinetic Stage — zero 2D card grid, zero card box around 3D */}
            <div className="relative h-[500px] w-full sm:h-[560px] lg:h-[620px]">
                <PublicIndexRackCanvas
                    items={rackItems}
                    selectedItemId={selectedSnippet?.id ?? null}
                    mode={mode}
                    sliderIndex={safeSliderIndex}
                    onSelectItem={handleSelect3DObject}
                    isLoading={isLoading}
                />

                {/* Subtle status / empty / error overlay when no live snippet objects are available */}
                {isLoading && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-6 z-20 flex justify-center">
                        <div className="inline-flex items-center gap-2 rounded-md border border-border bg-background/90 px-3.5 py-2 font-mono text-xs text-muted-foreground backdrop-blur-sm">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            <span>memuat objek snippet 3d...</span>
                        </div>
                    </div>
                )}

                {!isLoading && error && (
                    <div className="absolute inset-x-0 bottom-6 z-20 flex justify-center px-gutter">
                        <div className="flex flex-wrap items-center gap-3 rounded-md border border-destructive/40 bg-background/95 px-4 py-2.5 text-xs text-destructive backdrop-blur-sm">
                            <span>{error}</span>
                            <Button type="button" variant="outline" size="xs" onClick={onRefetch}>
                                Coba Lagi
                            </Button>
                        </div>
                    </div>
                )}

                {!isLoading && !error && snippets.length === 0 && (
                    <div className="absolute inset-x-0 bottom-6 z-20 flex justify-center px-gutter">
                        <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-background/95 px-4 py-2.5 text-xs text-muted-foreground backdrop-blur-sm">
                            <span>
                                {hasFilters
                                    ? "Tidak ada snippet publik yang cocok dengan filter."
                                    : "Belum ada snippet publik. Publikasikan snippet pertama Anda!"}
                            </span>
                            {hasFilters ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="xs"
                                    onClick={onResetFilters}
                                >
                                    Reset Filter
                                </Button>
                            ) : (
                                <Button asChild size="xs">
                                    <Link href="/snippets/new">Tulis Snippet</Link>
                                </Button>
                            )}
                        </div>
                    </div>
                )}

                {/* Pick-Up Close-Up Inspection Sheet when any 3D object is clicked */}
                <AnimatePresence>
                    {selectedSnippet && (
                        <div className="pointer-events-none absolute inset-0 z-30 mx-auto flex max-w-container-max items-end justify-end px-gutter py-4 lg:items-center">
                            <motion.aside
                                key={selectedSnippet.id}
                                initial={{ opacity: 0, x: 28, scale: 0.98 }}
                                animate={{ opacity: 1, x: 0, scale: 1 }}
                                exit={{ opacity: 0, x: 24, scale: 0.98 }}
                                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                                aria-label="Inspeksi detail snippet 3D"
                                className="pointer-events-auto flex max-h-[88%] w-full flex-col overflow-hidden rounded-lg border border-border bg-background/95 shadow-2xl backdrop-blur-md lg:max-h-[92%] lg:w-[540px]"
                            >
                                {/* Inspector Top Bar */}
                                <div className="flex items-center justify-between gap-2 border-b border-border bg-surface/80 px-4 py-2.5 font-mono text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className="h-2 w-2 rounded-full bg-led-public" />
                                        <span className="font-semibold text-foreground">
                                            OBJ {String(safeSliderIndex + 1).padStart(2, "0")} /{" "}
                                            {String(snippets.length).padStart(2, "0")}
                                        </span>
                                        <span className="text-border">·</span>
                                        <span className="text-muted-foreground">
                                            {getLanguageLabel(selectedSnippet.language)}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-1">
                                        {snippets.length > 1 && (
                                            <>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon-xs"
                                                    onClick={() => stepSlider(-1)}
                                                    aria-label="Snippet sebelumnya"
                                                >
                                                    <ChevronLeft className="h-3.5 w-3.5" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon-xs"
                                                    onClick={() => stepSlider(1)}
                                                    aria-label="Snippet berikutnya"
                                                >
                                                    <ChevronRight className="h-3.5 w-3.5" />
                                                </Button>
                                            </>
                                        )}
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="xs"
                                            onClick={() => setSelectedId(null)}
                                            className="ml-1 font-mono text-[11px]"
                                        >
                                            <X className="h-3 w-3" />
                                            <span>Kembalikan</span>
                                        </Button>
                                    </div>
                                </div>

                                {/* Scrollable Content: Metadata + Full Shiki Highlighted Code */}
                                <div className="space-y-4 overflow-y-auto p-5">
                                    <div className="space-y-2">
                                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                                            {selectedSnippet.author?.username && (
                                                <span className="inline-flex items-center gap-1 font-medium text-foreground">
                                                    <UserIcon className="h-3 w-3" />@
                                                    {selectedSnippet.author.username}
                                                </span>
                                            )}
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar className="h-3 w-3" />
                                                {formatSnippetDate(selectedSnippet.created_at)}
                                            </span>
                                            {selectedSnippet.forked_from && (
                                                <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-secondary-foreground">
                                                    <GitFork className="h-3 w-3" />
                                                    fork
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
                                            {selectedSnippet.title}
                                        </h3>

                                        <p className="text-sm leading-relaxed text-muted-foreground">
                                            {selectedSnippet.description}
                                        </p>

                                        {selectedSnippet.tags && selectedSnippet.tags.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5 pt-1">
                                                {selectedSnippet.tags.map((itemTag) => (
                                                    <button
                                                        key={itemTag.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedId(null);
                                                            onTagSelect(itemTag.slug);
                                                        }}
                                                        className="rounded border border-border bg-surface px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                                                    >
                                                        #{itemTag.name}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {selectedSnippet.code && (
                                        <div className="max-h-64 overflow-y-auto rounded-lg">
                                            <CodeBlockClient
                                                code={selectedSnippet.code}
                                                language={selectedSnippet.language}
                                                title={selectedSnippet.title}
                                                isPublic={selectedSnippet.is_public}
                                            />
                                        </div>
                                    )}

                                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                                        <div className="flex flex-wrap items-center gap-2">
                                            {selectedSnippet.slug && (
                                                <ShareUrlButton slug={selectedSnippet.slug} compact />
                                            )}
                                            <ForkButton
                                                snippetId={selectedSnippet.id}
                                                authorUsername={selectedSnippet.author?.username}
                                                compact
                                            />
                                        </div>

                                        {selectedSnippet.slug && (
                                            <Button asChild size="sm">
                                                <Link href={`/s/${selectedSnippet.slug}`}>
                                                    <span>Buka Halaman Penuh</span>
                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                </Link>
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </motion.aside>
                        </div>
                    )}
                </AnimatePresence>
            </div>

            {/* Frameless Bottom Kinetic Control Rail & Accessible Index Selector */}
            {snippets.length > 0 && (
                <div className="mx-auto max-w-container-max border-t border-border/75 px-gutter py-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="icon-sm"
                                onClick={() => stepSlider(-1)}
                                disabled={snippets.length <= 1}
                                aria-label="Geser slider ke kiri"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="icon-sm"
                                onClick={() => stepSlider(1)}
                                disabled={snippets.length <= 1}
                                aria-label="Geser slider ke kanan"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>

                            {activeSliderSnippet && (
                                <Button
                                    type="button"
                                    variant={selectedSnippet ? "secondary" : "default"}
                                    size="sm"
                                    onClick={() =>
                                        setSelectedId((curr) =>
                                            curr === activeSliderSnippet.id
                                                ? null
                                                : activeSliderSnippet.id
                                        )
                                    }
                                    className="font-mono text-xs"
                                >
                                    <Sparkles className="h-3.5 w-3.5" />
                                    <span>
                                        {selectedSnippet
                                            ? "Kembalikan Objek"
                                            : `Ambil: ${
                                                  activeSliderSnippet.title.length > 26
                                                      ? `${activeSliderSnippet.title.slice(0, 25)}…`
                                                      : activeSliderSnippet.title
                                              }`}
                                    </span>
                                </Button>
                            )}
                        </div>

                        {/* Direct clickable 3D object selector pills */}
                        <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                            {snippets.map((snippet, idx) => {
                                const isFocused = idx === safeSliderIndex;
                                const isPicked = selectedId === snippet.id;
                                return (
                                    <button
                                        key={snippet.id}
                                        type="button"
                                        onClick={() => {
                                            setSliderIndex(idx);
                                            setSelectedId(snippet.id);
                                        }}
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
                                        <span className="hidden max-w-24 truncate sm:inline">
                                            {snippet.title}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {meta && meta.totalPages > 1 && (
                        <div className="mt-4 flex items-center justify-center gap-3 border-t border-border/60 pt-4 font-mono">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={page <= 1}
                                onClick={() => {
                                    setSelectedId(null);
                                    setSliderIndex(0);
                                    onPageChange(Math.max(1, page - 1));
                                }}
                            >
                                Halaman Sebelumnya
                            </Button>
                            <span className="text-xs text-muted-foreground">
                                {meta.page} / {meta.totalPages}
                            </span>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={page >= meta.totalPages}
                                onClick={() => {
                                    setSelectedId(null);
                                    setSliderIndex(0);
                                    onPageChange(page + 1);
                                }}
                            >
                                Halaman Berikutnya
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
