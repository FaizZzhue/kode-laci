"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar, ChevronLeft, ChevronRight, ExternalLink, GitFork, User as UserIcon, X } from "lucide-react";
import { CodeBlockClient } from "@/components/snippets/code-block-client";
import { ForkButton } from "@/components/snippets/fork-button";
import { ShareUrlButton } from "@/components/snippets/share-url-button";
import { Button } from "@/components/ui/button";
import { formatSnippetDate, getLanguageLabel } from "@/lib/utils";
import type { PublicSnippetInspectorProps } from "@/types/components";

export function PublicSnippetInspector(props: PublicSnippetInspectorProps) {
    const { snippet, currentIndex, totalCount, onStep, onTagSelect, onClose } = props;

    return (
        <AnimatePresence>
            {snippet && (
                <div className="pointer-events-none absolute inset-0 z-30 mx-auto flex max-w-container-max items-end justify-end px-gutter py-4 lg:items-center">
                    <motion.aside
                        key={snippet.id}
                        initial={{ opacity: 0, x: 28, scale: 0.98 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 24, scale: 0.98 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        aria-label="Inspeksi detail snippet 3D"
                        className="pointer-events-auto flex max-h-[88%] w-full flex-col overflow-hidden rounded-lg border border-border bg-background/95 shadow-2xl backdrop-blur-md lg:max-h-[92%] lg:w-[540px]"
                    >
                        <div className="flex items-center justify-between gap-2 border-b border-border bg-surface/80 px-4 py-2.5 font-mono text-xs">
                            <div className="flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-led-public" />
                                <span className="font-semibold text-foreground">
                                    {String(currentIndex + 1).padStart(2, "0")} / {String(totalCount).padStart(2, "0")}
                                </span>
                                <span className="text-border">·</span>
                                <span className="text-muted-foreground">{getLanguageLabel(snippet.language)}</span>
                            </div>

                            <div className="flex items-center gap-1">
                                {totalCount > 1 && (
                                    <>
                                        <Button type="button" variant="ghost" size="icon-xs" onClick={() => onStep(-1)} aria-label="Snippet sebelumnya">
                                            <ChevronLeft className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button type="button" variant="ghost" size="icon-xs" onClick={() => onStep(1)} aria-label="Snippet berikutnya">
                                            <ChevronRight className="h-3.5 w-3.5" />
                                        </Button>
                                    </>
                                )}
                                <Button type="button" variant="outline" size="xs" onClick={onClose} className="ml-1 font-mono text-[11px]">
                                    <X className="h-3 w-3" />
                                    <span>Kembalikan</span>
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-4 overflow-y-auto p-5">
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
                                    {snippet.author?.username && (
                                        <Link href={`/u/${snippet.author.username}`} className="inline-flex items-center gap-1 font-medium text-foreground transition-colors hover:text-primary">
                                            <UserIcon className="h-3 w-3" />@{snippet.author.username}
                                        </Link>
                                    )}
                                    <span className="inline-flex items-center gap-1">
                                        <Calendar className="h-3 w-3" />
                                        {formatSnippetDate(snippet.created_at)}
                                    </span>
                                    {snippet.forked_from && (
                                        <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-secondary-foreground">
                                            <GitFork className="h-3 w-3" />
                                            fork
                                        </span>
                                    )}
                                </div>

                                <h3 className="font-display text-xl font-bold tracking-tight text-foreground">{snippet.title}</h3>
                                <p className="text-sm leading-relaxed text-muted-foreground">{snippet.description}</p>

                                {snippet.tags && snippet.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                        {snippet.tags.map((itemTag) => (
                                            <button
                                                key={itemTag.id}
                                                type="button"
                                                onClick={() => onTagSelect(itemTag.slug)}
                                                className="rounded border border-border bg-surface px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                                            >
                                                #{itemTag.name}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {snippet.code && (
                                <div className="max-h-64 overflow-y-auto rounded-lg">
                                    <CodeBlockClient code={snippet.code} language={snippet.language} title={snippet.title} isPublic={snippet.is_public} />
                                </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                                <div className="flex flex-wrap items-center gap-2">
                                    {snippet.slug && <ShareUrlButton slug={snippet.slug} compact />}
                                    <ForkButton snippetId={snippet.id} authorUsername={snippet.author?.username} compact />
                                </div>
                                {snippet.slug && (
                                    <Button asChild size="sm">
                                        <Link href={`/s/${snippet.slug}`}>
                                            <span>Buka Halaman Penuh</span>
                                            <ExternalLink className="h-3.5 w-3.5" />
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        </div>
                    </motion.aside>
                </div>
            )}
        </AnimatePresence>
    );
}
