"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
    ArrowDown,
    ArrowRight,
    Loader2,
    Search,
    Sparkles,
    Terminal,
    X,
} from "lucide-react";
import { LightRays } from "@/components/3d/light-rays";
import { WorkbenchShowcase } from "@/components/home/workbench-showcase";
import { BlurText } from "@/components/reactbits/blur-text";
import { ClickSpark } from "@/components/reactbits/click-spark";
import { DecryptedText } from "@/components/reactbits/decrypted-text";
import { Magnet } from "@/components/reactbits/magnet";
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

const Cabinet3DCanvas = dynamic(
    () =>
        import("@/components/3d/cabinet-3d-canvas").then(
            (mod) => mod.Cabinet3DCanvas
        ),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-[320px] w-full items-center justify-center rounded-2xl border border-border bg-card/70 font-mono text-xs text-muted-foreground sm:h-[360px]">
                menyiapkan kabinet 3d (.glb)...
            </div>
        ),
    }
);

export default function HomePage() {
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const { isAuthenticated } = useAuth();

    const [searchInput, setSearchInput] = useState("");
    const [language, setLanguage] = useState("");
    const [tag, setTag] = useState("");
    const [page, setPage] = useState(1);

    const debouncedQuery = useDebounce(searchInput.trim(), 280);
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

    const hasFilters = !!(debouncedQuery || language || tag);
    const activeDrawer = drawers.find((item) => item.id === language) ?? null;

    function handleSelectDrawer(drawerId: string) {
        setLanguage((current) => (current === drawerId ? "" : drawerId));
        setPage(1);
    }

    function resetAllFilters() {
        setSearchInput("");
        setLanguage("");
        setTag("");
        setPage(1);
    }

    return (
        <main className="flex-1">
            {/* Viewport Atas: Split Spatial Stage */}
            <section className="relative overflow-hidden border-b border-border">
                <div className="pointer-events-none absolute inset-0 opacity-85">
                    <LightRays
                        raysOrigin="top-right"
                        darkRaysColor="#f59e0b"
                        lightRaysColor="#d94e1f"
                        raysSpeed={0.85}
                        lightSpread={1.15}
                        rayLength={1.4}
                        mouseInfluence={0.28}
                    />
                </div>
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-linear-to-b from-background/30 via-background/70 to-background"
                />

                <div className="relative z-10 mx-auto grid max-w-container-max items-center gap-8 px-gutter py-10 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
                    {/* Sisi Kiri: HUD Overlay + Command Search Bar */}
                    <div className="space-y-6">
                        <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-card/85 px-3 py-1.5 font-mono text-xs text-muted-foreground shadow-2xs backdrop-blur-sm">
                            <Terminal className="h-3.5 w-3.5 text-primary" />
                            <DecryptedText
                                text="spatial code cabinet · fts prefix + /s/slug"
                                animateOn="view"
                                speed={28}
                                className="text-foreground"
                            />
                        </div>

                        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.08]">
                            <BlurText
                                text="Arsip snippet taktis dengan laci 3D dan pencarian instan."
                                delay={40}
                                animateBy="words"
                            />
                        </h1>

                        <p className="max-w-xl text-base leading-relaxed text-muted-foreground">
                            Kelola potongan kode privat, temukan ulang dalam hitungan
                            milidetik lewat prefix query seperti{" "}
                            <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">
                                reac
                            </code>
                            , dan bagikan tautan{" "}
                            <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">
                                /s/slug
                            </code>{" "}
                            dengan syntax highlighting Shiki.
                        </p>

                        {/* Command Search Bar terhubung ke /api/public/snippets */}
                        <div className="space-y-3 rounded-2xl border border-border bg-card/85 p-3.5 shadow-sm backdrop-blur-md">
                            <div className="relative">
                                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    ref={searchInputRef}
                                    type="search"
                                    value={searchInput}
                                    onChange={(e) => {
                                        setSearchInput(e.target.value);
                                        setPage(1);
                                    }}
                                    placeholder="Cari judul, deskripsi, atau isi kode (mis. reac, debounce, sql)..."
                                    aria-label="Cari code snippet publik"
                                    className="h-11 w-full rounded-xl border border-input bg-surface/90 pr-16 pl-10 font-mono text-xs text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none sm:text-sm"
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
                                    <kbd className="hidden rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline-block">
                                        /
                                    </kbd>
                                </div>
                            </div>

                            {/* Filter Cepat Bahasa */}
                            <div className="flex flex-wrap items-center gap-1.5">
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
                                                "relative rounded-lg px-2.5 py-1 font-mono text-xs font-medium transition-colors",
                                                isActive
                                                    ? "text-primary-foreground"
                                                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                                            )}
                                        >
                                            {isActive && (
                                                <motion.span
                                                    layoutId="hero-quick-lang"
                                                    transition={{
                                                        type: "spring",
                                                        stiffness: 420,
                                                        damping: 32,
                                                    }}
                                                    className="absolute inset-0 rounded-lg bg-foreground dark:bg-primary"
                                                />
                                            )}
                                            <span className="relative z-10">{item.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                            <ClickSpark sparkColor="#f59e0b" sparkCount={10}>
                                <Magnet magnetStrength={3.2} padding={48}>
                                    <Link
                                        href={isAuthenticated ? "/dashboard" : "/register"}
                                        className="group inline-flex h-11 items-center gap-2 rounded-lg bg-foreground px-5 text-sm font-semibold text-background transition-colors hover:bg-primary hover:text-primary-foreground"
                                    >
                                        <span>
                                            {isAuthenticated
                                                ? "Buka Laci Saya"
                                                : "Buat Laci Kode"}
                                        </span>
                                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                                    </Link>
                                </Magnet>
                            </ClickSpark>

                            <a
                                href="#explore"
                                className="inline-flex h-11 items-center gap-2 rounded-lg border border-border bg-card/85 px-5 text-sm font-medium text-foreground backdrop-blur-sm transition-colors hover:bg-accent"
                            >
                                <span>Jelajahi Indeks</span>
                                <ArrowDown className="h-3.5 w-3.5 text-muted-foreground" />
                            </a>
                        </div>
                    </div>

                    {/* Sisi Kanan: Interactive 3D Filing Cabinet Stage */}
                    <div className="relative space-y-3">
                        <Cabinet3DCanvas
                            variant="hero"
                            drawers={drawers}
                            activeDrawerId={language || null}
                            onSelectDrawer={handleSelectDrawer}
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card/85 px-4 py-2.5 font-mono text-xs backdrop-blur-sm">
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <Sparkles className="h-3.5 w-3.5 text-primary" />
                                <span>
                                    {activeDrawer
                                        ? `Filter laci aktif: ${activeDrawer.label}`
                                        : "Arahkan kursor untuk mengintip · klik laci untuk filter"}
                                </span>
                            </div>
                            {activeDrawer && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setLanguage("");
                                        setPage(1);
                                    }}
                                    className="rounded border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:border-primary/40"
                                >
                                    Reset Laci
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Viewport Bawah: Public Snippet Grid berbasis TiltedCard */}
            <section
                id="explore"
                className="mx-auto max-w-container-max px-gutter py-14 sm:py-16"
            >
                <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                    <div>
                        <span className="font-mono text-xs font-medium uppercase tracking-wider text-primary">
                            {"// INDEKS PUBLIK"}
                        </span>
                        <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                            Koleksi Snippet Komunitas
                        </h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {meta && (
                            <span className="font-mono text-xs text-muted-foreground">
                                {meta.total} hasil ditemukan
                            </span>
                        )}

                        <select
                            value={language}
                            onChange={(e) => {
                                setLanguage(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter bahasa laci publik"
                            className="h-9 rounded-lg border border-input bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none"
                        >
                            <option value="">Semua Bahasa</option>
                            {SUPPORTED_LANGUAGES.map((item) => (
                                <option key={item.value} value={item.value}>
                                    {item.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {hasFilters && (
                    <div className="mb-6 flex flex-wrap items-center gap-2 font-mono text-xs">
                        {debouncedQuery && (
                            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1 text-foreground">
                                query: &quot;{debouncedQuery}&quot;
                            </span>
                        )}
                        {language && (
                            <button
                                type="button"
                                onClick={() => {
                                    setLanguage("");
                                    setPage(1);
                                }}
                                className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 font-medium text-primary"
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
                                className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 font-medium text-primary"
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
                            Reset Semua Filter
                        </Button>
                    </div>
                )}

                {isLoading ? (
                    <div className="flex min-h-52 items-center justify-center rounded-xl border border-border bg-card/60">
                        <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                            <span>membuka laci publik...</span>
                        </div>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-8 text-center">
                        <p className="text-sm text-destructive">{error}</p>
                        <Button type="button" variant="outline" size="sm" onClick={refetch}>
                            Coba Lagi
                        </Button>
                    </div>
                ) : snippets.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-card/50 p-10 text-center">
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
            </section>

            <WorkbenchShowcase />
        </main>
    );
}
