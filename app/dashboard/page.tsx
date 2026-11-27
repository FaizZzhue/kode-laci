"use client";

import { Suspense, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Plus, Search, X } from "lucide-react";
import { SnippetCard } from "@/components/snippets/snippet-card";
import { Button } from "@/components/ui/button";
import { QUICK_LANGUAGES, SUPPORTED_LANGUAGES } from "@/constants/languages";
import { DASHBOARD_CABINET_DRAWERS } from "@/constants/reactbits";
import { useAuth } from "@/hooks/use-auth";
import { useDebounce } from "@/hooks/use-debounce";
import { useDrawerCounts } from "@/hooks/use-drawer-counts";
import { useSlashShortcut } from "@/hooks/use-slash-shortcut";
import { useMySnippets } from "@/hooks/use-snippets";
import { deleteSnippet, extractApiError } from "@/lib/snippet-api";
import { cn } from "@/lib/utils";
import type { VisibilityFilter } from "@/types";

const Cabinet3DCanvas = dynamic(
    () =>
        import("@/components/3d/cabinet-3d-canvas").then(
            (mod) => mod.Cabinet3DCanvas
        ),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-full w-full items-center justify-center lg:justify-end lg:pr-[20%]">
                <span className="font-mono text-xs text-muted-foreground">
                    menyiapkan laci 3d...
                </span>
            </div>
        ),
    }
);

function DashboardContent() {
    const searchParams = useSearchParams();
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const { user } = useAuth();
    const initialVis = searchParams.get("visibility");
    const defaultVisibility: VisibilityFilter =
        initialVis === "public" || initialVis === "private" ? initialVis : "all";

    const [visibility, setVisibility] = useState<VisibilityFilter>(defaultVisibility);
    const [searchInput, setSearchInput] = useState("");
    const [language, setLanguage] = useState("");
    const [tag, setTag] = useState("");
    const [page, setPage] = useState(1);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [actionError, setActionError] = useState<string | null>(null);

    const debouncedQuery = useDebounce(searchInput.trim(), 260);
    useSlashShortcut(searchInputRef);

    const { drawers: cabinetDrawers, refetchCounts } = useDrawerCounts(
        "/snippets",
        DASHBOARD_CABINET_DRAWERS,
        "visibility"
    );

    const { snippets, meta, isLoading, error, refetch } = useMySnippets({
        q: debouncedQuery || undefined,
        language: language || undefined,
        tag: tag || undefined,
        visibility,
        page,
        limit: 12,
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
            if (expandedId === id) {
                setExpandedId(null);
            }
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
            {/* Open frameless 3D Spatial Vault stage across the top of the dashboard */}
            <section className="relative overflow-hidden border-b border-border">
                <div className="h-[260px] w-full sm:h-[300px] lg:absolute lg:inset-0 lg:h-full">
                    <Cabinet3DCanvas
                        layout="vault"
                        drawers={cabinetDrawers}
                        activeDrawerId={visibility}
                        onSelectDrawer={handleSelectDrawer}
                    />
                </div>

                <div className="pointer-events-none relative z-10 mx-auto flex max-w-container-max flex-col justify-center px-gutter py-6 lg:min-h-[360px] lg:py-10">
                    <div className="pointer-events-auto max-w-xl space-y-5">
                        <div className="space-y-1.5">
                            <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                                ~/laci-saya{user ? ` · @${user.username}` : ""}
                            </span>
                            <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                                Koleksi Snippet
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                Klik laci pada kabinet 3D atau pilih tab di bawah untuk
                                menyaring arsip publik dan draft private Anda.
                            </p>
                        </div>

                        {/* Interactive vault tabs synced 1-to-1 with the 3D drawers */}
                        <div className="flex flex-wrap items-center gap-2">
                            {cabinetDrawers.map((drawer) => {
                                const isActive = visibility === drawer.id;
                                return (
                                    <button
                                        key={drawer.id}
                                        type="button"
                                        onClick={() => handleSelectDrawer(drawer.id)}
                                        className={cn(
                                            "inline-flex items-center gap-2 rounded-md border px-3 py-2 font-mono text-xs transition-colors",
                                            isActive
                                                ? "border-foreground bg-foreground text-background"
                                                : "border-border bg-background/85 text-muted-foreground backdrop-blur-xs hover:border-foreground/30 hover:text-foreground"
                                        )}
                                    >
                                        <span
                                            className="h-1.5 w-1.5 rounded-full"
                                            style={{ backgroundColor: drawer.ledColor }}
                                        />
                                        <span>{drawer.label}</span>
                                        {typeof drawer.count === "number" && (
                                            <span className="opacity-70">{drawer.count}</span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>

                        <div>
                            <Button asChild>
                                <Link href="/snippets/new">
                                    <Plus className="h-4 w-4" />
                                    Simpan Snippet Baru
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </section>

            {/* Workspace Toolbar & Expandable Snippet Grid */}
            <section className="mx-auto max-w-container-max space-y-6 px-gutter py-8 lg:py-10">
                <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-[1fr_210px]">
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
                                placeholder="Cari judul, kode, atau tag di laci Anda (tekan /)..."
                                aria-label="Cari snippet milik Anda"
                                className="h-10 w-full rounded-md border border-input bg-card pr-10 pl-10 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none sm:text-sm"
                            />
                            {searchInput && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSearchInput("");
                                        setPage(1);
                                    }}
                                    aria-label="Bersihkan pencarian"
                                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>

                        <select
                            value={language}
                            onChange={(e) => {
                                setLanguage(e.target.value);
                                setPage(1);
                            }}
                            aria-label="Filter bahasa"
                            className="h-10 rounded-md border border-input bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                        >
                            <option value="">Semua Bahasa</option>
                            {SUPPORTED_LANGUAGES.map((lang) => (
                                <option key={lang.value} value={lang.value}>
                                    {lang.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {QUICK_LANGUAGES.map((item) => {
                                const active = language === item.value;
                                return (
                                    <button
                                        key={item.value || "all-lang"}
                                        type="button"
                                        onClick={() => {
                                            setLanguage(item.value);
                                            setPage(1);
                                        }}
                                        className={cn(
                                            "rounded border px-2.5 py-1 font-mono text-[11px] transition-colors",
                                            active
                                                ? "border-primary bg-primary/10 font-medium text-primary"
                                                : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                                        )}
                                    >
                                        {item.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex items-center gap-2 font-mono text-xs">
                            {tag && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setTag("");
                                        setPage(1);
                                    }}
                                    className="inline-flex items-center gap-1 rounded border border-primary/35 bg-primary/10 px-2 py-0.5 text-primary"
                                >
                                    #{tag}
                                    <X className="h-3 w-3" />
                                </button>
                            )}
                            {hasFilters && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="xs"
                                    onClick={resetFilters}
                                >
                                    Reset Filter
                                </Button>
                            )}
                            {meta && (
                                <span className="text-muted-foreground">
                                    {meta.total} hasil
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {actionError && (
                    <div
                        role="alert"
                        className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
                    >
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
                        <Button type="button" variant="outline" size="sm" onClick={refetch}>
                            Coba Lagi
                        </Button>
                    </div>
                ) : snippets.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border bg-card/40 p-10 text-center">
                        <p className="font-display text-sm font-semibold text-foreground">
                            {hasFilters
                                ? "Tidak ada snippet yang cocok dengan filter."
                                : "Laci Anda masih kosong."}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {hasFilters
                                ? "Coba kata kunci lain atau reset filter aktif."
                                : "Simpan potongan kode pertama Anda agar tidak hilang di repo lama."}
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
                                    <div
                                        key={snippet.id}
                                        className={
                                            expandedId === snippet.id
                                                ? "md:col-span-2"
                                                : undefined
                                        }
                                    >
                                        <SnippetCard
                                            snippet={snippet}
                                            mode="owner"
                                            index={idx}
                                            isExpanded={expandedId === snippet.id}
                                            onToggleExpand={(id) =>
                                                setExpandedId((curr) =>
                                                    curr === id ? null : id
                                                )
                                            }
                                            onDelete={handleDelete}
                                            isDeleting={deletingId === snippet.id}
                                            onTagClick={(slug) => {
                                                setTag(slug);
                                                setPage(1);
                                            }}
                                        />
                                    </div>
                                ))}
                            </AnimatePresence>
                        </motion.div>

                        {meta && meta.totalPages > 1 && (
                            <div className="flex items-center justify-center gap-3 pt-2 font-mono">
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
        </main>
    );
}

export default function DashboardPage() {
    return (
        <Suspense
            fallback={
                <div className="flex flex-1 items-center justify-center py-20 font-mono text-xs text-muted-foreground">
                    memuat dashboard...
                </div>
            }
        >
            <DashboardContent />
        </Suspense>
    );
}
