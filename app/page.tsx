"use client";

import { useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowRight, Loader2, Search, X } from "lucide-react";
import { SystemAnatomySection } from "@/components/home/system-anatomy-section";
import { SnippetCard } from "@/components/snippets/snippet-card";
import { Button } from "@/components/ui/button";
import { QUICK_LANGUAGES, SUPPORTED_LANGUAGES } from "@/constants/languages";
import { HERO_CABINET_DRAWERS } from "@/constants/reactbits";
import { useAuth } from "@/hooks/use-auth";
import { useDebounce } from "@/hooks/use-debounce";
import { useDrawerCounts } from "@/hooks/use-drawer-counts";
import { useSlashShortcut } from "@/hooks/use-slash-shortcut";
import { usePublicSnippets } from "@/hooks/use-snippets";
import { cn, getLanguageLabel } from "@/lib/utils";
import type { PublicRackItem } from "@/types/reactbits";

const Cabinet3DCanvas = dynamic(
    () =>
        import("@/components/3d/cabinet-3d-canvas").then(
            (mod) => mod.Cabinet3DCanvas
        ),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-full w-full items-center justify-center lg:justify-end lg:pr-[18%]">
                <span className="font-mono text-xs text-muted-foreground">
                    menyiapkan instrumen 3d...
                </span>
            </div>
        ),
    }
);

const PublicIndexRackCanvas = dynamic(
    () =>
        import("@/components/3d/public-index-rack-canvas").then(
            (mod) => mod.PublicIndexRackCanvas
        ),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-full w-full items-center justify-center lg:justify-end lg:pr-[18%]">
                <span className="font-mono text-xs text-muted-foreground">
                    menyiapkan rak indeks 3d...
                </span>
            </div>
        ),
    }
);

export default function HomePage() {
    const router = useRouter();
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const { isAuthenticated } = useAuth();

    const [searchInput, setSearchInput] = useState("");
    const [language, setLanguage] = useState("");
    const [tag, setTag] = useState("");
    const [page, setPage] = useState(1);
    const [hoveredSnippetId, setHoveredSnippetId] = useState<string | null>(null);

    const debouncedQuery = useDebounce(searchInput.trim(), 260);
    useSlashShortcut(searchInputRef);

    const { drawers } = useDrawerCounts(
        "/public/snippets",
        HERO_CABINET_DRAWERS,
        "language"
    );

    const { snippets, meta, isLoading, error, refetch } = usePublicSnippets({
        q: debouncedQuery || undefined,
        language: language || undefined,
        tag: tag || undefined,
        page,
        limit: 12,
    });

    const rackItems = useMemo<PublicRackItem[]>(
        () =>
            snippets.slice(0, 6).map((snippet) => ({
                id: snippet.id,
                title: snippet.title,
                language: snippet.language,
                slug: snippet.slug,
                authorUsername: snippet.author?.username ?? null,
                isPublic: snippet.is_public,
            })),
        [snippets]
    );

    const hasFilters = !!(debouncedQuery || language || tag);

    function handleSelectDrawer(drawerId: string) {
        setLanguage((current) => (current === drawerId ? "" : drawerId));
        setPage(1);
    }

    function handleSelectRackItem(item: PublicRackItem) {
        if (item.slug) {
            router.push(`/s/${item.slug}`);
            return;
        }
        setHoveredSnippetId(item.id);
    }

    function resetAllFilters() {
        setSearchInput("");
        setLanguage("");
        setTag("");
        setPage(1);
    }

    return (
        <main className="flex-1">
            {/* Open full-bleed 3D stage — no card wrapper around the WebGL scene */}
            <section className="relative overflow-hidden border-b border-border">
                {/* Frameless 3D canvas spans the full viewport width on desktop */}
                <div className="h-[340px] w-full sm:h-[400px] lg:absolute lg:inset-0 lg:h-full">
                    <Cabinet3DCanvas
                        layout="hero"
                        drawers={drawers}
                        activeDrawerId={language || null}
                        onSelectDrawer={handleSelectDrawer}
                    />
                </div>

                {/* Editorial left overlay; pointer-events-none preserves open drag across the 3D scene */}
                <div className="pointer-events-none relative z-10 mx-auto flex max-w-container-max flex-col justify-between px-gutter pt-4 pb-8 lg:min-h-[620px] lg:h-[calc(100vh-3.5rem)] lg:max-h-[820px] lg:py-14">
                    <div className="pointer-events-auto max-w-xl space-y-6 lg:my-auto">
                        <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                            <span>KODELACI / ARSIP SNIPPET 01—03</span>
                        </div>

                        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.05]">
                            Satu laci presisi untuk potongan kode yang terus dipakai ulang.
                        </h1>

                        <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                            Simpan draft private, cari cepat lewat prefix kata seperti{" "}
                            <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">
                                reac
                            </code>
                            , atau bagikan lewat tautan{" "}
                            <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">
                                /s/slug
                            </code>{" "}
                            dengan highlight Shiki.
                        </p>

                        {/* Integrated hairline command search strip */}
                        <div className="space-y-3 pt-1">
                            <div className="relative">
                                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    id="command-search-input"
                                    ref={searchInputRef}
                                    type="search"
                                    value={searchInput}
                                    onChange={(e) => {
                                        setSearchInput(e.target.value);
                                        setPage(1);
                                    }}
                                    placeholder="Cari judul, deskripsi, atau isi kode (mis. reac, sql, debounce)..."
                                    aria-label="Cari code snippet publik"
                                    className="h-11 w-full rounded-md border border-input bg-background/90 pr-16 pl-10 font-mono text-xs text-foreground backdrop-blur-sm placeholder:text-muted-foreground/75 focus:border-primary focus:outline-none sm:text-sm"
                                />
                                <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1.5">
                                    {searchInput && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSearchInput("");
                                                setPage(1);
                                            }}
                                            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                                            aria-label="Bersihkan kata kunci"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                    <kbd className="hidden rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
                                        /
                                    </kbd>
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-1 gap-y-1 border-b border-border/80 pb-2">
                                {QUICK_LANGUAGES.map((item) => {
                                    const isActive = language === item.value;
                                    return (
                                        <button
                                            key={item.value || "all"}
                                            type="button"
                                            onClick={() => {
                                                setLanguage(item.value);
                                                setPage(1);
                                            }}
                                            className={cn(
                                                "relative px-2.5 py-1 font-mono text-xs transition-colors",
                                                isActive
                                                    ? "font-semibold text-foreground"
                                                    : "text-muted-foreground hover:text-foreground"
                                            )}
                                        >
                                            <span>{item.label}</span>
                                            {isActive && (
                                                <motion.span
                                                    layoutId="hero-quick-lang-line"
                                                    transition={{
                                                        type: "spring",
                                                        stiffness: 420,
                                                        damping: 34,
                                                    }}
                                                    className="absolute right-2 -bottom-2 left-2 h-0.5 bg-primary"
                                                />
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            <Link
                                href={isAuthenticated ? "/dashboard" : "/register"}
                                className="group inline-flex h-10 items-center gap-2 rounded-md bg-foreground px-4 text-sm font-semibold text-background transition-colors hover:bg-primary hover:text-primary-foreground"
                            >
                                <span>
                                    {isAuthenticated ? "Buka Laci Saya" : "Buat Laci Kode"}
                                </span>
                                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                            </Link>

                            <a
                                href="#explore"
                                className="inline-flex h-10 items-center gap-2 rounded-md border border-border bg-background/80 px-4 text-sm font-medium text-foreground backdrop-blur-sm transition-colors hover:border-foreground/30"
                            >
                                <span>Indeks Publik</span>
                                <ArrowDown className="h-3.5 w-3.5 text-muted-foreground" />
                            </a>
                        </div>
                    </div>

                    {/* Frameless bottom rail synced directly to the 3D cabinet drawers */}
                    <div className="pointer-events-auto mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-border/70 pt-4 font-mono text-[11px] lg:mt-0">
                        <div className="flex flex-wrap items-center gap-4">
                            {drawers.map((drawer) => {
                                const active = language === drawer.id;
                                return (
                                    <button
                                        key={drawer.id}
                                        type="button"
                                        onClick={() => handleSelectDrawer(drawer.id)}
                                        className={cn(
                                            "inline-flex items-center gap-2 transition-colors",
                                            active
                                                ? "font-semibold text-foreground"
                                                : "text-muted-foreground hover:text-foreground"
                                        )}
                                    >
                                        <span
                                            className="h-1.5 w-1.5 rounded-full"
                                            style={{ backgroundColor: drawer.ledColor }}
                                        />
                                        <span>
                                            {drawer.indexCode} {drawer.shortTitle}
                                        </span>
                                        {typeof drawer.count === "number" && (
                                            <span className="text-muted-foreground">
                                                ({drawer.count})
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        <span className="hidden text-muted-foreground sm:inline">
                            geser untuk putar · klik laci untuk filter
                        </span>
                    </div>
                </div>
            </section>

            {/* Architectural Public Snippet Catalogue with live frameless 3D Cartridge Rack */}
            <section id="explore" className="relative">
                {/* Frameless 3D Cartridge Rack header band synced with the grid below */}
                <div className="relative overflow-hidden border-b border-border/80">
                    <div className="h-[230px] w-full sm:h-[270px] lg:absolute lg:inset-0 lg:h-full">
                        <PublicIndexRackCanvas
                            items={rackItems}
                            activeItemId={hoveredSnippetId}
                            onHoverItem={setHoveredSnippetId}
                            onSelectItem={handleSelectRackItem}
                            isLoading={isLoading}
                        />
                    </div>

                    <div className="pointer-events-none relative z-10 mx-auto max-w-container-max px-gutter py-8 lg:min-h-[300px] lg:py-12">
                        <div className="pointer-events-auto max-w-lg space-y-4">
                            <div>
                                <span className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-widest text-primary">
                                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-led-public" />
                                    INDEKS PUBLIK
                                </span>
                                <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                    Koleksi Snippet Komunitas
                                </h2>
                                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                                    Arahkan kursor ke kartu atau kartrid 3D untuk menyalakan
                                    sorotan sinkron, lalu klik kartrid untuk langsung membuka
                                    tautan publiknya.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 pt-1">
                                <select
                                    value={language}
                                    onChange={(e) => {
                                        setLanguage(e.target.value);
                                        setPage(1);
                                    }}
                                    aria-label="Filter bahasa laci publik"
                                    className="h-9 rounded-md border border-input bg-card/90 px-3 font-mono text-xs text-foreground backdrop-blur-xs focus:border-primary focus:outline-none"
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
                                        {meta.total} snippet terindeks
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="mx-auto max-w-container-max px-gutter py-10 sm:py-12">
                    {hasFilters && (
                        <div className="mb-6 flex flex-wrap items-center gap-2 font-mono text-xs">
                            {debouncedQuery && (
                                <span className="inline-flex items-center gap-1.5 rounded border border-border bg-card px-2.5 py-1 text-foreground">
                                    q: &quot;{debouncedQuery}&quot;
                                </span>
                            )}
                            {language && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setLanguage("");
                                        setPage(1);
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
                                        setTag("");
                                        setPage(1);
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
                                onClick={resetAllFilters}
                            >
                                Reset Filter
                            </Button>
                        </div>
                    )}

                    {isLoading ? (
                        <div className="flex min-h-52 items-center justify-center rounded-lg border border-border bg-card/60">
                            <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                                <span>membuka laci publik...</span>
                            </div>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-8 text-center">
                            <p className="text-sm text-destructive">{error}</p>
                            <Button type="button" variant="outline" size="sm" onClick={refetch}>
                                Coba Lagi
                            </Button>
                        </div>
                    ) : snippets.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-border bg-card/40 p-10 text-center">
                            <p className="font-display text-sm font-semibold text-foreground">
                                Tidak ada snippet publik yang cocok.
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {hasFilters
                                    ? "Coba kata kunci lebih pendek atau reset filter yang aktif."
                                    : "Buat akun dan publikasikan snippet pertama di laci publik."}
                            </p>
                        </div>
                    ) : (
                        <>
                            <motion.div
                                layout
                                className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
                            >
                                <AnimatePresence mode="popLayout">
                                    {snippets.map((snippet, idx) => (
                                        <SnippetCard
                                            key={snippet.id}
                                            snippet={snippet}
                                            mode="public"
                                            index={idx}
                                            isHighlighted={hoveredSnippetId === snippet.id}
                                            onHoverChange={setHoveredSnippetId}
                                            onTagClick={(slug) => {
                                                setTag(slug);
                                                setPage(1);
                                            }}
                                        />
                                    ))}
                                </AnimatePresence>
                            </motion.div>

                            {meta && meta.totalPages > 1 && (
                                <div className="mt-8 flex items-center justify-center gap-3 font-mono">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={page <= 1}
                                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    >
                                        Sebelumnya
                                    </Button>
                                    <span className="text-xs text-muted-foreground">
                                        {meta.page} / {meta.totalPages}
                                    </span>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={page >= meta.totalPages}
                                        onClick={() => setPage((p) => p + 1)}
                                    >
                                        Berikutnya
                                    </Button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </section>

            <SystemAnatomySection />
        </main>
    );
}
