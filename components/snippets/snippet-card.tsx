"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar, ExternalLink, GitFork, Globe, Lock, Pencil } from "lucide-react";
import { CodeBlockClient } from "@/components/snippets/code-block-client";
import { SnippetCardActions } from "@/components/snippets/snippet-card-actions";
import { Button } from "@/components/ui/button";
import { useCardTilt } from "@/hooks/use-card-tilt";
import { cn, formatSnippetDate, getCodePreview, getLanguageLabel } from "@/lib/utils";
import type { SnippetCardProps } from "@/types/components";

export function SnippetCard(props: SnippetCardProps) {
    const {
        snippet, mode, onDelete, isDeleting = false, onTagClick,
        isExpanded = false, onToggleExpand, isHighlighted = false, onHoverChange, index = 0,
    } = props;

    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const {
        cardRef, shouldReduceMotion, tiltEnabled,
        rotateX, rotateY, sheenOpacity, sheenBg,
        handleMouseMove, handleMouseEnter, handleMouseLeave,
    } = useCardTilt(isExpanded);

    const publicHref = snippet.slug ? `/s/${snippet.slug}` : null;
    const codePreview = getCodePreview(snippet.code, 4);

    return (
        <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseEnter={() => { onHoverChange?.(snippet.id); handleMouseEnter(); }}
            onMouseLeave={() => { onHoverChange?.(null); handleMouseLeave(); }}
            className="h-full [perspective:1100px]"
        >
            <motion.article
                layout
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, rotateX: 6 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.28, delay: Math.min(index * 0.035, 0.18), ease: [0.22, 1, 0.36, 1] }}
                style={{ rotateX: tiltEnabled ? rotateX : 0, rotateY: tiltEnabled ? rotateY : 0 }}
                className={cn(
                    "group relative flex h-full flex-col justify-between overflow-hidden rounded-lg border bg-card p-5 transition-colors [transform-style:preserve-3d]",
                    isHighlighted ? "border-primary/80 ring-1 ring-primary/35" : "border-border hover:border-foreground/35"
                )}
            >
                <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0" style={{ opacity: tiltEnabled ? sheenOpacity : 0, background: sheenBg }} />
                <div
                    aria-hidden="true"
                    className={cn(
                        "pointer-events-none absolute inset-x-0 top-0 h-0.5 transition-opacity duration-200",
                        snippet.is_public ? "bg-led-public" : "bg-led-private",
                        isHighlighted ? "opacity-100" : "opacity-0 group-hover:opacity-70"
                    )}
                />

                <div className="relative z-10">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-foreground">
                            <span aria-hidden="true" className={cn("h-1.5 w-1.5 rounded-full transition-transform duration-200 group-hover:scale-125", snippet.is_public ? "bg-led-public" : "bg-led-private")} />
                            {getLanguageLabel(snippet.language)}
                        </span>

                        <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
                            {snippet.forked_from && (
                                <span className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-secondary-foreground" title="Hasil fork dari snippet publik">
                                    <GitFork className="h-3 w-3" />fork
                                </span>
                            )}
                            {mode === "owner" && (
                                <span className={cn("inline-flex items-center gap-1 text-[11px] font-medium", snippet.is_public ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400")}>
                                    {snippet.is_public ? <><Globe className="h-3 w-3" />publik</> : <><Lock className="h-3 w-3" />private</>}
                                </span>
                            )}
                        </div>
                    </div>

                    <h3 className="font-display mb-1.5 text-base font-semibold tracking-tight text-foreground">
                        {mode === "public" && publicHref ? (
                            <Link href={publicHref} className="transition-colors group-hover:text-primary">{snippet.title}</Link>
                        ) : onToggleExpand ? (
                            <button type="button" onClick={() => onToggleExpand(snippet.id)} className="text-left transition-colors group-hover:text-primary">{snippet.title}</button>
                        ) : (
                            <Link href={`/snippets/${snippet.id}/edit`} className="transition-colors group-hover:text-primary">{snippet.title}</Link>
                        )}
                    </h3>

                    <p className="mb-3.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">{snippet.description}</p>

                    {!isExpanded && codePreview && (
                        <pre className="mb-3.5 max-h-24 overflow-hidden border-l-2 border-border bg-surface/75 px-3 py-2 font-mono text-[11px] leading-relaxed text-muted-foreground transition-all duration-200 group-hover:border-primary/70 group-hover:bg-surface">
                            <code>{codePreview}</code>
                        </pre>
                    )}

                    {snippet.tags && snippet.tags.length > 0 && (
                        <div className="mb-4 flex flex-wrap gap-1.5">
                            {snippet.tags.map((tag) =>
                                onTagClick ? (
                                    <button key={tag.id} type="button" onClick={() => onTagClick(tag.slug)} className="rounded border border-border bg-surface/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground">
                                        #{tag.name}
                                    </button>
                                ) : (
                                    <span key={tag.id} className="rounded border border-border bg-surface/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                                        #{tag.name}
                                    </span>
                                )
                            )}
                        </div>
                    )}
                </div>

                <AnimatePresence initial={false}>
                    {isExpanded && snippet.code && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.2 }} className="relative z-10 mb-4 overflow-hidden">
                            <div className="space-y-2.5 pt-1">
                                <CodeBlockClient code={snippet.code} language={snippet.language} title={snippet.title} isPublic={snippet.is_public} />
                                <div className="flex flex-wrap items-center justify-end gap-2">
                                    {publicHref && snippet.is_public && (
                                        <Button asChild variant="outline" size="xs">
                                            <Link href={publicHref}><ExternalLink className="h-3 w-3" />Halaman Publik</Link>
                                        </Button>
                                    )}
                                    <Button asChild size="xs">
                                        <Link href={`/snippets/${snippet.id}/edit`}><Pencil className="h-3 w-3" />Edit Snippet</Link>
                                    </Button>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="relative z-10 flex min-h-8 flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2.5 truncate font-mono text-[11px]">
                        {mode === "public" && snippet.author?.username && (
                            <Link href={`/u/${snippet.author.username}`} className="font-medium text-foreground transition-colors hover:text-primary">
                                @{snippet.author.username}
                            </Link>
                        )}
                        <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" />{formatSnippetDate(snippet.created_at)}</span>
                    </div>

                    <SnippetCardActions
                        snippet={snippet}
                        mode={mode}
                        publicHref={publicHref}
                        isExpanded={isExpanded}
                        isDeleting={isDeleting}
                        confirmingDelete={confirmingDelete}
                        onToggleExpand={onToggleExpand}
                        onDelete={onDelete}
                        onConfirmDeleteChange={setConfirmingDelete}
                    />
                </div>
            </motion.article>
        </div>
    );
}
