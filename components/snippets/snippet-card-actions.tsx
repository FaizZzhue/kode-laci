"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronUp, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { CopyButton } from "@/components/snippets/copy-button";
import { ForkButton } from "@/components/snippets/fork-button";
import { ShareUrlButton } from "@/components/snippets/share-url-button";
import { Button } from "@/components/ui/button";
import type { SnippetCardActionsProps } from "@/types/components";

export function SnippetCardActions(props: SnippetCardActionsProps) {
    const {
        snippet, mode, publicHref, isExpanded, isDeleting, confirmingDelete,
        onToggleExpand, onDelete, onConfirmDeleteChange,
    } = props;

    if (mode === "public") {
        return (
            <div className="flex items-center gap-1">
                {snippet.code && <CopyButton text={snippet.code} compact />}
                <ForkButton snippetId={snippet.id} authorUsername={snippet.author?.username} compact />
                {publicHref && (
                    <Button asChild variant="outline" size="xs">
                        <Link href={publicHref} className="font-mono text-[11px]">
                            <span>Buka</span>
                            <ExternalLink className="h-3 w-3" />
                        </Link>
                    </Button>
                )}
            </div>
        );
    }

    return (
        <AnimatePresence mode="wait" initial={false}>
            {confirmingDelete && onDelete ? (
                <motion.div
                    key="confirm-delete"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.12 }}
                    className="flex items-center gap-1"
                >
                    <span className="font-mono text-[11px] text-destructive">Hapus?</span>
                    <Button type="button" variant="destructive" size="xs" disabled={isDeleting} onClick={() => onDelete(snippet.id)}>
                        Ya
                    </Button>
                    <Button type="button" variant="ghost" size="xs" disabled={isDeleting} onClick={() => onConfirmDeleteChange(false)}>
                        Batal
                    </Button>
                </motion.div>
            ) : (
                <motion.div
                    key="actions"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.12 }}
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
                            {isExpanded ? <><ChevronUp className="h-3 w-3" />Tutup</> : <><ChevronDown className="h-3 w-3" />Baca</>}
                        </Button>
                    )}
                    {snippet.is_public && snippet.slug && <ShareUrlButton slug={snippet.slug} compact />}
                    {publicHref && (
                        <Button asChild variant="ghost" size="icon-xs" title="Buka halaman publik">
                            <Link href={publicHref} aria-label="Buka halaman publik snippet">
                                <ExternalLink className="h-3.5 w-3.5" />
                            </Link>
                        </Button>
                    )}
                    <Button asChild variant="ghost" size="icon-xs" title="Edit snippet">
                        <Link href={`/snippets/${snippet.id}/edit`} aria-label="Edit snippet">
                            <Pencil className="h-3.5 w-3.5" />
                        </Link>
                    </Button>
                    {onDelete && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            disabled={isDeleting}
                            onClick={() => onConfirmDeleteChange(true)}
                            aria-label="Hapus snippet"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                    )}
                </motion.div>
            )}
        </AnimatePresence>
    );
}
