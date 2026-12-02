"use client";

import { useEffect, useMemo, useState } from "react";
import { History, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { computeLineDiff } from "@/lib/code-diff";
import { fetchSnippetVersions, restoreSnippetVersion } from "@/lib/post-mvp-api";
import { extractApiError } from "@/lib/snippet-api";
import { cn, formatSnippetDate, getLanguageLabel } from "@/lib/utils";
import type { Snippet, SnippetVersion } from "@/types";

interface SnippetVersionHistoryProps {
    snippetId: string;
    currentCode: string;
    onRestored: (snippet: Snippet) => void;
}

export function SnippetVersionHistory({ snippetId, currentCode, onRestored }: SnippetVersionHistoryProps) {
    const [versions, setVersions] = useState<SnippetVersion[]>([]);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [restoring, setRestoring] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        fetchSnippetVersions(snippetId)
            .then((items) => {
                if (!active) return;
                setVersions(items);
                setSelectedId(items[0]?.id ?? null);
            })
            .catch(() => { if (active) setVersions([]); })
            .finally(() => { if (active) setIsLoading(false); });
        return () => { active = false; };
    }, [snippetId]);

    const selected = versions.find((v) => v.id === selectedId) ?? null;
    const diffLines = useMemo(
        () => (selected ? computeLineDiff(selected.code, currentCode) : []),
        [selected, currentCode]
    );

    async function handleRestore() {
        if (!selected) return;
        setRestoring(true);
        setError(null);
        try {
            const restored = await restoreSnippetVersion(snippetId, selected.id);
            const updatedVersions = await fetchSnippetVersions(snippetId);
            setVersions(updatedVersions);
            onRestored(restored);
        } catch (err) {
            setError(extractApiError(err, "Gagal memulihkan versi."));
        } finally {
            setRestoring(false);
        }
    }

    return (
        <section className="mx-auto w-full max-w-container-max px-gutter pb-12">
            <div className="rounded-lg border border-border bg-card p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                    <div className="flex items-center gap-2">
                        <History className="h-4 w-4 text-primary" />
                        <h2 className="font-display text-base font-semibold text-foreground">Riwayat Versi</h2>
                        <span className="font-mono text-xs text-muted-foreground">({versions.length} snapshot)</span>
                    </div>
                    {selected && (
                        <Button type="button" size="xs" variant="outline" onClick={handleRestore} disabled={restoring}>
                            {restoring ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                            <span>Pulihkan v{selected.version_number}</span>
                        </Button>
                    )}
                </div>

                {error && <p className="mb-3 rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">{error}</p>}

                {isLoading ? (
                    <div className="flex items-center gap-2 py-6 font-mono text-xs text-muted-foreground">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />memuat riwayat versi...
                    </div>
                ) : versions.length === 0 ? (
                    <p className="py-4 font-mono text-xs text-muted-foreground">
                        Belum ada snapshot versi. Setiap kali Anda menyimpan perubahan kode, versi sebelumnya tersimpan otomatis di sini.
                    </p>
                ) : (
                    <div className="grid gap-4 lg:grid-cols-[220px_1fr]">
                        <div className="space-y-1.5">
                            {versions.map((ver) => (
                                <button
                                    key={ver.id}
                                    type="button"
                                    onClick={() => setSelectedId(ver.id)}
                                    className={cn(
                                        "w-full rounded-md border px-3 py-2 text-left font-mono text-xs transition-colors",
                                        selectedId === ver.id
                                            ? "border-primary bg-primary/10 text-foreground"
                                            : "border-border bg-surface/60 text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="font-semibold text-foreground">v{ver.version_number}</span>
                                        <span className="text-[10px]">{getLanguageLabel(ver.language)}</span>
                                    </div>
                                    <p className="mt-0.5 truncate text-[10px] text-muted-foreground">{formatSnippetDate(ver.created_at)}</p>
                                </button>
                            ))}
                        </div>

                        {selected && (
                            <div className="overflow-hidden rounded-md border border-border bg-surface">
                                <div className="flex items-center justify-between border-b border-border px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
                                    <span>Diff: v{selected.version_number} → Versi Saat Ini</span>
                                    <span className="truncate">{selected.title}</span>
                                </div>
                                <pre className="max-h-72 overflow-auto p-3 font-mono text-xs leading-5">
                                    {diffLines.map((line, idx) => (
                                        <div
                                            key={idx}
                                            className={cn(
                                                "px-2",
                                                line.type === "added" && "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                                                line.type === "removed" && "bg-destructive/15 text-destructive"
                                            )}
                                        >
                                            <span className="mr-2 select-none opacity-60">
                                                {line.type === "added" ? "+" : line.type === "removed" ? "-" : " "}
                                            </span>
                                            <span>{line.text}</span>
                                        </div>
                                    ))}
                                </pre>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
