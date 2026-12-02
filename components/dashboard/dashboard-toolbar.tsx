"use client";

import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { QUICK_LANGUAGES, SUPPORTED_LANGUAGES } from "@/constants/languages";
import { cn } from "@/lib/utils";
import type { DashboardToolbarProps } from "@/types/components";

export function DashboardToolbar(props: DashboardToolbarProps) {
    const {
        searchInput, searchInputRef, language, tag, hasFilters, totalCount,
        onSearchChange, onLanguageChange, onClearTag, onResetFilters,
    } = props;

    return (
        <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-[1fr_210px]">
                <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                        id="command-search-input"
                        ref={searchInputRef}
                        type="search"
                        value={searchInput}
                        onChange={(e) => onSearchChange(e.target.value)}
                        placeholder="Cari judul, kode, atau tag di laci Anda (tekan /)..."
                        aria-label="Cari snippet milik Anda"
                        className="h-10 w-full rounded-md border border-input bg-card pr-10 pl-10 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none sm:text-sm"
                    />
                    {searchInput && (
                        <button
                            type="button"
                            onClick={() => onSearchChange("")}
                            aria-label="Bersihkan pencarian"
                            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>

                <select
                    value={language}
                    onChange={(e) => onLanguageChange(e.target.value)}
                    aria-label="Filter bahasa"
                    className="h-10 rounded-md border border-input bg-card px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
                >
                    <option value="">Semua Bahasa</option>
                    {SUPPORTED_LANGUAGES.map((lang) => (
                        <option key={lang.value} value={lang.value}>{lang.label}</option>
                    ))}
                </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                    {QUICK_LANGUAGES.map((item) => (
                        <button
                            key={item.value || "all-lang"}
                            type="button"
                            onClick={() => onLanguageChange(item.value)}
                            className={cn(
                                "rounded border px-2.5 py-1 font-mono text-[11px] transition-colors",
                                language === item.value
                                    ? "border-primary bg-primary/10 font-medium text-primary"
                                    : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                            )}
                        >
                            {item.label}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2 font-mono text-xs">
                    {tag && (
                        <button
                            type="button"
                            onClick={onClearTag}
                            className="inline-flex items-center gap-1 rounded border border-primary/35 bg-primary/10 px-2 py-0.5 text-primary"
                        >
                            #{tag}
                            <X className="h-3 w-3" />
                        </button>
                    )}
                    {hasFilters && <Button type="button" variant="ghost" size="xs" onClick={onResetFilters}>Reset Filter</Button>}
                    {typeof totalCount === "number" && <span className="text-muted-foreground">{totalCount} hasil</span>}
                </div>
            </div>
        </div>
    );
}
