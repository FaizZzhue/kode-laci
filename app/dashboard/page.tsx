"use client";

import { Suspense, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { DashboardToolbar } from "@/components/dashboard/dashboard-toolbar";
import { DashboardVaultHero } from "@/components/dashboard/dashboard-vault-hero";
import { SnippetCard } from "@/components/snippets/snippet-card";
import { Button } from "@/components/ui/button";
import { DASHBOARD_CABINET_DRAWERS } from "@/constants/reactbits";
import { useAuth } from "@/hooks/use-auth";
import { useDebounce } from "@/hooks/use-debounce";
import { useDrawerCounts } from "@/hooks/use-drawer-counts";
import { useSlashShortcut } from "@/hooks/use-slash-shortcut";
import { useMySnippets } from "@/hooks/use-snippets";
import { deleteSnippet, extractApiError } from "@/lib/snippet-api";
import type { VisibilityFilter } from "@/types";

function DashboardContent() {
    const searchParams = useSearchParams();
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const { user } = useAuth();
    const initialVis = searchParams.get("visibility");
    const defaultVis: VisibilityFilter = initialVis === "public" || initialVis === "private" ? initialVis : "all";

    const [visibility, setVisibility] = useState<VisibilityFilter>(defaultVis);
    const [searchInput, setSearchInput] = useState("");
    const [language, setLanguage] = useState("");
    const [tag, setTag] = useState("");
    const [page, setPage] = useState(1);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    const debouncedQuery = useDebounce(searchInput.trim(), 260);
    useSlashShortcut(searchInputRef);

    const { drawers: cabinetDrawers, refetchCounts } = useDrawerCounts("/snippets", DASHBOARD_CABINET_DRAWERS, "visibility");
    const { snippets, meta, isLoading, error, refetch } = useMySnippets({
        q: debouncedQuery || undefined, language: language || undefined, tag: tag || undefined, visibility, page, limit: 12,
    });

    function handleSelectDrawer(drawerId: string) {
        if (drawerId === "all" || drawerId === "public" || drawerId === "private") {
            setVisibility(drawerId);
            setPage(1);
        }
    }

    async function handleDelete(id: string) {
        setActionError(null);
        setDeletingId(id);
        try {
            await deleteSnippet(id);
            if (expandedId === id) setExpandedId(null);
            await refetch();
            refetchCounts();
        } catch (err) {
            setActionError(extractApiError(err, "Gagal menghapus snippet."));
        } finally {
            setDeletingId(null);
        }
    }

    function resetFilters() {
        setSearchInput("");
        setLanguage("");
        setTag("");
        setVisibility("all");
        setPage(1);
    }

    const hasFilters = !!(debouncedQuery || language || tag || visibility !== "all");

    return (
        <main className="flex-1">
            <DashboardVaultHero
                username={user?.username}
                visibility={visibility}
                drawers={cabinetDrawers}
                onSelectDrawer={handleSelectDrawer}
            />

            <section className="mx-auto max-w-container-max space-y-6 px-gutter py-8 lg:py-10">
                <DashboardToolbar
                    searchInput={searchInput}
                    searchInputRef={searchInputRef}
                    language={language}
                    tag={tag}
                    hasFilters={hasFilters}
                    totalCount={meta?.total}
                    onSearchChange={(val) => { setSearchInput(val); setPage(1); }}
                    onLanguageChange={(val) => { setLanguage(val); setPage(1); }}
                    onClearTag={() => { setTag(""); setPage(1); }}
                    onResetFilters={resetFilters}
                />

                {actionError && (
                    <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
                        {actionError}
                    </div>
                )}

                {isLoading ? (
                    <div className="flex min-h-48 items-center justify-center rounded-lg border border-border bg-card/60">
                        <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                            <span>membuka laci...</span>
                        </div>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-8 text-center">
                        <p className="text-sm text-destructive">{error}</p>
                        <Button type="button" variant="outline" size="sm" onClick={refetch}>Coba Lagi</Button>
                    </div>
                ) : snippets.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border bg-card/40 p-10 text-center">
                        <p className="font-display text-sm font-semibold text-foreground">
                            {hasFilters ? "Tidak ada snippet yang cocok dengan filter." : "Laci Anda masih kosong."}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {hasFilters ? "Coba kata kunci lain atau reset filter aktif." : "Simpan potongan kode pertama Anda di sini."}
                        </p>
                        {!hasFilters && (
                            <Button asChild size="sm" className="mt-4">
                                <Link href="/snippets/new">Simpan Snippet Pertama</Link>
                            </Button>
                        )}
                    </div>
                ) : (
                    <>
                        <motion.div layout className="grid gap-4 md:grid-cols-2">
                            <AnimatePresence mode="popLayout">
                                {snippets.map((snippet, idx) => (
                                    <div key={snippet.id} className={expandedId === snippet.id ? "md:col-span-2" : undefined}>
                                        <SnippetCard
                                            snippet={snippet}
                                            mode="owner"
                                            index={idx}
                                            isExpanded={expandedId === snippet.id}
                                            onToggleExpand={(id) => setExpandedId((curr) => (curr === id ? null : id))}
                                            onDelete={handleDelete}
                                            isDeleting={deletingId === snippet.id}
                                            onTagClick={(slug) => { setTag(slug); setPage(1); }}
                                        />
                                    </div>
                                ))}
                            </AnimatePresence>
                        </motion.div>

                        {meta && meta.totalPages > 1 && (
                            <div className="flex items-center justify-center gap-3 pt-2 font-mono">
                                <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                                    Sebelumnya
                                </Button>
                                <span className="text-xs text-muted-foreground">{meta.page} / {meta.totalPages}</span>
                                <Button type="button" variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage((p) => p + 1)}>
                                    Berikutnya
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </section>
        </main>
    );
}

export default function DashboardPage() {
    return (
        <Suspense fallback={<div className="flex flex-1 items-center justify-center py-20 font-mono text-xs text-muted-foreground">memuat dashboard...</div>}>
            <DashboardContent />
        </Suspense>
    );
}
