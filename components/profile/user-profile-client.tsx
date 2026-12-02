"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { SnippetCard } from "@/components/snippets/snippet-card";
import { cn, getLanguageLabel } from "@/lib/utils";
import type { LanguageStat, Snippet } from "@/types";

interface UserProfileClientProps {
    username: string;
    snippets: Snippet[];
    topLanguages: LanguageStat[];
}

export function UserProfileClient({ username, snippets, topLanguages }: UserProfileClientProps) {
    const [selectedLang, setSelectedLang] = useState("");
    const [selectedTag, setSelectedTag] = useState("");
    const [query, setQuery] = useState("");

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return snippets.filter((item) => {
            if (selectedLang && item.language !== selectedLang) return false;
            if (selectedTag && !item.tags?.some((t) => t.slug === selectedTag)) return false;
            if (q) {
                const hay = `${item.title} ${item.description} ${item.language} ${item.code ?? ""}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [snippets, selectedLang, selectedTag, query]);

    return (
        <section className="mx-auto w-full max-w-container-max space-y-6 px-gutter py-8 lg:py-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => setSelectedLang("")}
                        className={cn(
                            "rounded border px-2.5 py-1 font-mono text-[11px] transition-colors",
                            selectedLang === ""
                                ? "border-primary bg-primary/10 font-medium text-primary"
                                : "border-border bg-card text-muted-foreground hover:text-foreground"
                        )}
                    >
                        Semua ({snippets.length})
                    </button>
                    {topLanguages.slice(0, 8).map((item) => (
                        <button
                            key={item.language}
                            type="button"
                            onClick={() => setSelectedLang((curr) => (curr === item.language ? "" : item.language))}
                            className={cn(
                                "rounded border px-2.5 py-1 font-mono text-[11px] transition-colors",
                                selectedLang === item.language
                                    ? "border-primary bg-primary/10 font-medium text-primary"
                                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                            )}
                        >
                            {getLanguageLabel(item.language)} ({item.count})
                        </button>
                    ))}
                </div>

                <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={`Cari di laci @${username}...`}
                        aria-label={`Cari snippet milik @${username}`}
                        className="h-9 w-full rounded-md border border-input bg-card pr-8 pl-8 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery("")}
                            aria-label="Bersihkan pencarian"
                            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>
            </div>

            {selectedTag && (
                <div className="flex items-center gap-2 font-mono text-xs">
                    <button
                        type="button"
                        onClick={() => setSelectedTag("")}
                        className="inline-flex items-center gap-1 rounded border border-primary/35 bg-primary/10 px-2.5 py-1 text-primary"
                    >
                        #{selectedTag}
                        <X className="h-3 w-3" />
                    </button>
                </div>
            )}

            {filtered.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border bg-card/40 p-10 text-center">
                    <p className="font-display text-sm font-semibold text-foreground">
                        {snippets.length === 0
                            ? `@${username} belum memiliki snippet publik.`
                            : "Tidak ada snippet yang cocok dengan filter."}
                    </p>
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2">
                    {filtered.map((snippet, idx) => (
                        <SnippetCard
                            key={snippet.id}
                            snippet={snippet}
                            mode="public"
                            index={idx}
                            onTagClick={(slug) => setSelectedTag(slug)}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}
