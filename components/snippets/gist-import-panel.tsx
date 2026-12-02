"use client";

import { useState } from "react";
import { Check, Download, ExternalLink, FileCode2, GitBranch, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSnippet, extractApiError, importGistPreview } from "@/lib/snippet-api";
import { getLanguageLabel } from "@/lib/utils";
import type { GistFilePreview, GistImportPreview, SnippetPayload } from "@/types";

interface GistImportPanelProps {
    onApplyFile: (values: Partial<SnippetPayload>) => void;
    onBulkImported: () => void;
}

export function GistImportPanel({ onApplyFile, onBulkImported }: GistImportPanelProps) {
    const [url, setUrl] = useState("");
    const [isFetching, setIsFetching] = useState(false);
    const [isBulkSaving, setIsBulkSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [preview, setPreview] = useState<GistImportPreview | null>(null);
    const [appliedFile, setAppliedFile] = useState<string | null>(null);

    async function handleFetch(event: React.FormEvent) {
        event.preventDefault();
        if (!url.trim()) return;
        setError(null);
        setAppliedFile(null);
        setIsFetching(true);

        try {
            const data = await importGistPreview(url.trim());
            setPreview(data);
            if (data.files.length === 1) {
                applyToForm(data.files[0]);
            }
        } catch (err) {
            setPreview(null);
            setError(extractApiError(err, "Gagal membaca GitHub Gist."));
        } finally {
            setIsFetching(false);
        }
    }

    function applyToForm(file: GistFilePreview) {
        onApplyFile({
            title: file.title,
            description: file.description,
            language: file.language,
            code: file.code,
            tags: file.tags,
            is_public: false,
        });
        setAppliedFile(file.filename);
    }

    async function handleImportAll() {
        if (!preview || preview.files.length === 0) return;
        setError(null);
        setIsBulkSaving(true);
        try {
            for (const file of preview.files) {
                await createSnippet({
                    title: file.title,
                    description: file.description,
                    language: file.language,
                    code: file.code.length >= 10 ? file.code : `${file.code}\n// imported from gist`,
                    tags: file.tags,
                    is_public: false,
                });
            }
            onBulkImported();
        } catch (err) {
            setError(extractApiError(err, "Sebagian file gagal diimpor."));
        } finally {
            setIsBulkSaving(false);
        }
    }

    return (
        <div className="mx-auto w-full max-w-container-max px-gutter pt-6">
            <div className="rounded-lg border border-border bg-card/85 p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-surface text-foreground">
                            <GitBranch className="h-4 w-4" />
                        </div>
                        <div>
                            <p className="font-display text-sm font-semibold text-foreground">Impor dari GitHub Gist</p>
                            <p className="text-xs text-muted-foreground">Tempel URL atau ID Gist publik untuk mengisi form otomatis.</p>
                        </div>
                    </div>

                    <form onSubmit={handleFetch} className="flex w-full max-w-lg gap-2">
                        <input
                            type="text"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            placeholder="https://gist.github.com/username/gist-id"
                            aria-label="URL atau ID GitHub Gist"
                            className="h-9 flex-1 rounded-md border border-input bg-background px-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                        />
                        <Button type="submit" size="sm" variant="outline" disabled={isFetching || !url.trim()}>
                            {isFetching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                            <span>Ambil</span>
                        </Button>
                    </form>
                </div>

                {error && (
                    <p role="alert" className="mt-3 rounded border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                        {error}
                    </p>
                )}

                {preview && (
                    <div className="mt-4 space-y-3 border-t border-border pt-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <span>{preview.files.length} file ditemukan</span>
                                {preview.ownerLogin && <span>· @{preview.ownerLogin}</span>}
                                <a href={preview.htmlUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                                    <span>Buka Gist</span>
                                    <ExternalLink className="h-3 w-3" />
                                </a>
                            </div>
                            {preview.files.length > 1 && (
                                <Button type="button" size="xs" onClick={handleImportAll} disabled={isBulkSaving}>
                                    {isBulkSaving && <Loader2 className="h-3 w-3 animate-spin" />}
                                    <span>Impor Semua ({preview.files.length}) sebagai Draft</span>
                                </Button>
                            )}
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2">
                            {preview.files.map((file) => {
                                const isApplied = appliedFile === file.filename;
                                return (
                                    <div key={file.filename} className="flex items-center justify-between gap-2 rounded-md border border-border bg-surface/70 px-3 py-2">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <FileCode2 className="h-4 w-4 shrink-0 text-primary" />
                                            <div className="min-w-0">
                                                <p className="truncate font-mono text-xs font-medium text-foreground">{file.filename}</p>
                                                <p className="font-mono text-[10px] text-muted-foreground">{getLanguageLabel(file.language)}</p>
                                            </div>
                                        </div>
                                        <Button type="button" size="xs" variant={isApplied ? "secondary" : "outline"} onClick={() => applyToForm(file)}>
                                            {isApplied ? <><Check className="h-3 w-3" />Terisi</> : "Isi Form"}
                                        </Button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
