"use client";

import { useEffect, useRef, useState } from "react";
import { HeroSection } from "@/components/home/hero-section";
import { PublicIndex3DSection } from "@/components/home/public-index-3d-section";
import { SystemAnatomySection } from "@/components/home/system-anatomy-section";
import { HERO_CABINET_DRAWERS } from "@/constants/reactbits";
import { useAuth } from "@/hooks/use-auth";
import { useDebounce } from "@/hooks/use-debounce";
import { useDrawerCounts } from "@/hooks/use-drawer-counts";
import { useSlashShortcut } from "@/hooks/use-slash-shortcut";
import { usePublicSnippets } from "@/hooks/use-snippets";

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
        q: debouncedQuery || undefined, language: language || undefined, tag: tag || undefined, page, limit: 12,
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
            <HeroSection
                isAuthenticated={isAuthenticated}
                drawers={drawers}
                language={language}
                searchInput={searchInput}
                searchInputRef={searchInputRef}
                paperRaised={paperRaised}
                activePaperSnippet={activeDrawerSnippets[safePaperIdx] ?? null}
                paperIndex={safePaperIdx}
                paperTotal={activeDrawerSnippets.length}
                isLoading={isLoading}
                onSearchChange={(val) => { setSearchInput(val); setPage(1); }}
                onSelectDrawer={handleSelectDrawer}
                onSelectQuickLanguage={(val) => { setLanguage(val); setPaperRaised(false); setPaperSnippetIdx(0); setPage(1); }}
                onTogglePaper={() => { setPaperRaised((prev) => !prev); setPaperSnippetIdx(0); }}
                onStepPaper={(delta) => setPaperSnippetIdx((i) => i + delta)}
                onClosePaper={() => setPaperRaised(false)}
            />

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
