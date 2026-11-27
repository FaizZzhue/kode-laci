"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
    Calendar,
    ChevronDown,
    ChevronUp,
    ExternalLink,
    GitFork,
    Globe,
    Lock,
    Pencil,
    Trash2,
} from "lucide-react";
import { CodeBlockClient } from "@/components/snippets/code-block-client";
import { CopyButton } from "@/components/snippets/copy-button";
import { ForkButton } from "@/components/snippets/fork-button";
import { ShareUrlButton } from "@/components/snippets/share-url-button";
import { Button } from "@/components/ui/button";
import { TiltedCard } from "@/components/ui/tilted-card";
import { formatSnippetDate, getCodePreview, getLanguageLabel } from "@/lib/utils";
import type { SnippetCardProps } from "@/types/components";

/**
 * Interactive tactile TiltedCard for both public exploration and the owner vault.
 */
export function SnippetCard({
    snippet,
    mode,
    onDelete,
    isDeleting = false,
    onTagClick,
    isExpanded = false,
    onToggleExpand,
    index = 0,
}: SnippetCardProps) {
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const publicHref = snippet.slug ? `/s/${snippet.slug}` : null;
    const codePreview = getCodePreview(snippet.code, 4);

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.24, delay: Math.min(index * 0.035, 0.2) }}
            className="h-full"
        >
            <TiltedCard
                className="h-full"
                rotateAmplitude={isExpanded ? 0 : 6}
                scaleOnHover={isExpanded ? 1 : 1.015}
                glareMaxOpacity={isExpanded ? 0 : 0.16}
            >
                <article className="group flex h-full flex-col justify-between rounded-xl border border-border/90 bg-card/95 p-5 shadow-sm backdrop-blur-sm transition-colors hover:border-primary/45 hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-black/35">
                    <div>
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2 py-0.5 font-mono text-[11px] font-medium text-foreground">
                                <span
                                    aria-hidden="true"
                                    className={`h-1.5 w-1.5 rounded-full ${
                                        snippet.is_public
                                            ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]"
                                            : "bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.75)]"
                                    }`}
                                />
                                {getLanguageLabel(snippet.language)}
                            </span>

                            <div className="flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground">
                                {snippet.forked_from && (
                                    <span
                                        className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 text-secondary-foreground"
                                        title="Hasil fork dari snippet publik"
                                    >
                                        <GitFork className="h-3 w-3" />
                                        fork
                                    </span>
                                )}
                                {mode === "owner" && (
                                    <span
                                        className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-medium ${
                                            snippet.is_public
                                                ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                                : "border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                        }`}
                                    >
                                        {snippet.is_public ? (
                                            <>
                                                <Globe className="h-3 w-3" />
                                                publik
                                            </>
                                        ) : (
                                            <>
                                                <Lock className="h-3 w-3" />
                                                private
                                            </>
                                        )}
                                    </span>
                                )}
                            </div>
                        </div>

                        <h3 className="font-display mb-1.5 text-base font-semibold tracking-tight text-foreground">
                            {mode === "public" && publicHref ? (
                                <Link
                                    href={publicHref}
                                    className="transition-colors group-hover:text-primary"
                                >
                                    {snippet.title}
                                </Link>
                            ) : onToggleExpand ? (
                                <button
                                    type="button"
                                    onClick={() => onToggleExpand(snippet.id)}
                                    className="text-left transition-colors group-hover:text-primary"
                                >
                                    {snippet.title}
                                </button>
                            ) : (
                                <Link
                                    href={`/snippets/${snippet.id}/edit`}
                                    className="transition-colors group-hover:text-primary"
                                >
                                    {snippet.title}
                                </Link>
                            )}
                        </h3>

                        <p className="mb-3.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                            {snippet.description}
                        </p>

                        {!isExpanded && codePreview && (
                            <pre className="mb-3.5 max-h-24 overflow-hidden rounded-lg border border-border/80 bg-surface/90 px-3 py-2 font-mono text-[11px] leading-relaxed text-muted-foreground">
                                <code>{codePreview}</code>
                            </pre>
                        )}

                        {snippet.tags && snippet.tags.length > 0 && (
                            <div className="mb-4 flex flex-wrap gap-1.5">
                                {snippet.tags.map((tag) =>
                                    onTagClick ? (
                                        <button
                                            key={tag.id}
                                            type="button"
                                            onClick={() => onTagClick(tag.slug)}
                                            className="rounded border border-border bg-surface px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                                        >
                                            #{tag.name}
                                        </button>
                                    ) : (
                                        <span
                                            key={tag.id}
                                            className="rounded border border-border bg-surface px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
                                        >
                                            #{tag.name}
                                        </span>
                                    )
                                )}
                            </div>
                        )}
                    </div>

                    <AnimatePresence initial={false}>
                        {isExpanded && snippet.code && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.22 }}
                                className="mb-4 overflow-hidden"
                            >
                                <div className="space-y-2.5 pt-1">
                                    <CodeBlockClient
                                        code={snippet.code}
                                        language={snippet.language}
                                        title={snippet.title}
                                        isPublic={snippet.is_public}
                                    />
                                    <div className="flex flex-wrap items-center justify-end gap-2">
                                        {publicHref && snippet.is_public && (
                                            <Button asChild variant="outline" size="xs">
                                                <Link href={publicHref}>
                                                    <ExternalLink className="h-3 w-3" />
                                                    Halaman Publik
                                                </Link>
                                            </Button>
                                        )}
                                        <Button asChild size="xs">
                                            <Link href={`/snippets/${snippet.id}/edit`}>
                                                <Pencil className="h-3 w-3" />
                                                Edit Snippet
                                            </Link>
                                        </Button>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <div className="flex min-h-8 flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                        <div className="flex items-center gap-2 truncate font-mono text-[11px]">
                            {mode === "public" && snippet.author?.username && (
                                <span className="font-medium text-foreground">
                                    @{snippet.author.username}
                                </span>
                            )}
                            <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatSnippetDate(snippet.created_at)}
                            </span>
                        </div>

                        {mode === "public" ? (
                            <div className="flex items-center gap-1">
                                {snippet.code && <CopyButton text={snippet.code} compact />}
                                <ForkButton
                                    snippetId={snippet.id}
                                    authorUsername={snippet.author?.username}
                                    compact
                                />
                                {publicHref && (
                                    <Button asChild variant="outline" size="xs">
                                        <Link
                                            href={publicHref}
                                            className="font-mono text-[11px]"
                                        >
                                            <span>View</span>
                                            <ExternalLink className="h-3 w-3" />
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        ) : (
                            <AnimatePresence mode="wait" initial={false}>
                                {confirmingDelete && onDelete ? (
                                    <motion.div
                                        key="confirm-delete"
                                        initial={{ opacity: 0, x: 8 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 8 }}
                                        transition={{ duration: 0.14 }}
                                        className="flex items-center gap-1"
                                    >
                                        <span className="font-mono text-[11px] text-destructive">
                                            Hapus?
                                        </span>
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            size="xs"
                                            disabled={isDeleting}
                                            onClick={() => onDelete(snippet.id)}
                                        >
                                            Ya
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="xs"
                                            disabled={isDeleting}
                                            onClick={() => setConfirmingDelete(false)}
                                        >
                                            Batal
                                        </Button>
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="actions"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ duration: 0.14 }}
                                        className="flex items-center gap-1"
                                    >
                                        {onToggleExpand && snippet.code && (
                                            <Button
                                                type="button"
                                                variant={isExpanded ? "secondary" : "ghost"}
                                                size="xs"
                                                onClick={() => onToggleExpand(snippet.id)}
                                                className="font-mono text-[11px]"
                                                aria-expanded={isExpanded}
                                            >
                                                {isExpanded ? (
                                                    <>
                                                        <ChevronUp className="h-3 w-3" />
                                                        Tutup
                                                    </>
                                                ) : (
                                                    <>
                                                        <ChevronDown className="h-3 w-3" />
                                                        Baca
                                                    </>
                                                )}
                                            </Button>
                                        )}
                                        {snippet.is_public && snippet.slug && (
                                            <ShareUrlButton slug={snippet.slug} compact />
                                        )}
                                        {publicHref && (
                                            <Button
                                                asChild
                                                variant="ghost"
                                                size="icon-xs"
                                                title="Buka halaman publik"
                                            >
                                                <Link
                                                    href={publicHref}
                                                    aria-label="Buka halaman publik snippet"
                                                >
                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                </Link>
                                            </Button>
                                        )}
                                        <Button
                                            asChild
                                            variant="ghost"
                                            size="icon-xs"
                                            title="Edit snippet"
                                        >
                                            <Link
                                                href={`/snippets/${snippet.id}/edit`}
                                                aria-label="Edit snippet"
                                            >
                                                <Pencil className="h-3.5 w-3.5" />
                                            </Link>
                                        </Button>
                                        {onDelete && (
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon-xs"
                                                disabled={isDeleting}
                                                onClick={() => setConfirmingDelete(true)}
                                                aria-label="Hapus snippet"
                                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        )}
                    </div>
                </article>
            </TiltedCard>
        </motion.div>
    );
}
