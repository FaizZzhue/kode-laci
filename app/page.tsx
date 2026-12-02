"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowDown, ArrowRight, X } from "lucide-react";
import { HeroPaperPreview } from "@/components/home/hero-paper-preview";
import { PublicIndex3DSection } from "@/components/home/public-index-3d-section";
import { SystemAnatomySection } from "@/components/home/system-anatomy-section";
import { QUICK_LANGUAGES } from "@/constants/languages";
import { HERO_CABINET_DRAWERS } from "@/constants/reactbits";
import { useAuth } from "@/hooks/use-auth";
import { useDebounce } from "@/hooks/use-debounce";
import { useDrawerCounts } from "@/hooks/use-drawer-counts";
import { useSlashShortcut } from "@/hooks/use-slash-shortcut";
import { usePublicSnippets } from "@/hooks/use-snippets";
import { cn } from "@/lib/utils";

const Cabinet3DCanvas = dynamic(
    () => import("@/components/3d/cabinet-3d-canvas").then((mod) => mod.Cabinet3DCanvas),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-full w-full items-center justify-center lg:justify-end lg:pr-[18%]">
                <span className="font-mono text-xs text-muted-foreground">memuat tampilan 3d...</span>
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
    const [paperRaised, setPaperRaised] = useState(false);
    const [paperSnippetIdx, setPaperSnippetIdx] = useState(0);

    const debouncedQuery = useDebounce(searchInput.trim(), 260);
    useSlashShortcut(searchInputRef);

    const { drawers } = useDrawerCounts("/public/snippets", HERO_CABINET_DRAWERS, "language");
    const { snippets, meta, isLoading, error, refetch } = usePublicSnippets({
        q: debouncedQuery || undefined,
        language: language || undefined,
        tag: tag || undefined,
        page,
        limit: 12,
    });

    const hasFilters = !!(debouncedQuery || language || tag);
    const activeDrawerSnippets = language
        ? snippets.filter((item) => item.language.toLowerCase() === language.toLowerCase())
        : snippets;
    const safePaperIdx = activeDrawerSnippets.length > 0
        ? ((paperSnippetIdx % activeDrawerSnippets.length) + activeDrawerSnippets.length) % activeDrawerSnippets.length
        : 0;

    useEffect(() => {
        if (!paperRaised) return;
        const onEsc = (e: KeyboardEvent) => { if (e.key === "Escape") setPaperRaised(false); };
        window.addEventListener("keydown", onEsc);
        return () => window.removeEventListener("keydown", onEsc);
    }, [paperRaised]);

    function handleSelectDrawer(drawerId: string) {
        setLanguage((current) => (current === drawerId ? "" : drawerId));
        setPaperRaised(false);
        setPaperSnippetIdx(0);
        setPage(1);
    }

    function resetAllFilters() {
        setSearchInput("");
        setLanguage("");
        setTag("");
        setPaperRaised(false);
        setPaperSnippetIdx(0);
        setPage(1);
    }

    return (
        <main className="flex-1 bg-background">
            <section className="relative overflow-hidden">
                <div className="h-[340px] w-full [mask-image:linear-gradient(to_bottom,black_92%,transparent_100%)] sm:h-[400px] lg:absolute lg:inset-0 lg:h-full">
                    <Cabinet3DCanvas
                        layout="hero"
                        drawers={drawers}
                        activeDrawerId={language || null}
                        onSelectDrawer={handleSelectDrawer}
                        isPaperRaised={paperRaised}
                        onPaperClick={() => { setPaperRaised((prev) => !prev); setPaperSnippetIdx(0); }}
                    />
                </div>

                <div className="pointer-events-none relative z-10 mx-auto flex max-w-container-max flex-col justify-between px-gutter pt-4 pb-8 lg:min-h-[620px] lg:h-[calc(100vh-3.5rem)] lg:max-h-[820px] lg:py-14">
                    <div className="pointer-events-auto max-w-xl space-y-6 lg:my-auto">
                        <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                            <span>kodelaci · arsip snippet</span>
                        </div>

                        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-5xl sm:leading-[1.05]">
                            Simpan dan cari potongan kode yang sering dipakai ulang.
                        </h1>

                        <p className="max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                            Simpan draft private, cari cepat lewat potongan kata seperti{" "}
                            <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">reac</code>
                            , atau bagikan lewat tautan{" "}
                            <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-xs text-foreground">/s/slug</code>{" "}
                            dengan highlight Shiki.
                        </p>

                        <div className="space-y-3 pt-1">
                            <div className="relative">
                                {/* <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                <input
                                    id="command-search-input"
                                    ref={searchInputRef}
                                    type="search"
                                    value={searchInput}
                                    onChange={(e) => { setSearchInput(e.target.value); setPage(1); }}
                                    placeholder="Cari judul, deskripsi, atau isi kode (mis. reac, sql, debounce)..."
                                    aria-label="Cari code snippet publik"
                                    className="h-11 w-full rounded-md border border-input bg-background/90 pr-16 pl-10 font-mono text-xs text-foreground backdrop-blur-sm placeholder:text-muted-foreground/75 focus:border-primary focus:outline-none sm:text-sm"
                                /> */}
                                <div className="absolute top-1/2 right-2.5 flex -translate-y-1/2 items-center gap-1.5">
                                    {searchInput && (
                                        <button
                                            type="button"
                                            onClick={() => { setSearchInput(""); setPage(1); }}
                                            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                                            aria-label="Bersihkan kata kunci"
                                        >
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-1 gap-y-1 border-b border-border/80 pb-2">
                                {QUICK_LANGUAGES.map((item) => {
                                    const isActive = language === item.value;
                                    return (
                                        <button
                                            key={item.value || "all"}
                                            type="button"
                                            onClick={() => { setLanguage(item.value); setPaperRaised(false); setPaperSnippetIdx(0); setPage(1); }}
                                            className={cn(
                                                "relative px-2.5 py-1 font-mono text-xs transition-colors",
                                                isActive ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground"
                                            )}
                                        >
                                            <span>{item.label}</span>
                                            {isActive && (
                                                <motion.span
                                                    layoutId="hero-quick-lang-line"
                                                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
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
                                <span>{isAuthenticated ? "Buka Laci Saya" : "Buat Laci Kode"}</span>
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
                </div>

                {/* Code sheet preview raised when clicking papers inside an open 3D drawer */}
                <HeroPaperPreview
                    isOpen={paperRaised}
                    language={language}
                    snippet={activeDrawerSnippets[safePaperIdx] ?? null}
                    currentIndex={safePaperIdx}
                    totalCount={activeDrawerSnippets.length}
                    isLoading={isLoading}
                    onStep={(delta) => setPaperSnippetIdx((i) => i + delta)}
                    onClose={() => setPaperRaised(false)}
                />
            </section>

            <PublicIndex3DSection
                snippets={snippets}
                meta={meta}
                isLoading={isLoading}
                error={error}
                debouncedQuery={debouncedQuery}
                language={language}
                tag={tag}
                page={page}
                hasFilters={hasFilters}
                onLanguageChange={(nextLang) => { setLanguage(nextLang); setPage(1); }}
                onTagSelect={(slug) => { setTag(slug); setPage(1); }}
                onClearTag={() => { setTag(""); setPage(1); }}
                onResetFilters={resetAllFilters}
                onPageChange={setPage}
                onRefetch={refetch}
            />

            <SystemAnatomySection />
        </main>
    );
}
