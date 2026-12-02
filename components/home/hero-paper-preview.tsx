"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ExternalLink, FileCode2, X } from "lucide-react";
import { CodeBlockClient } from "@/components/snippets/code-block-client";
import { Button } from "@/components/ui/button";
import { getLanguageLabel } from "@/lib/utils";
import type { HeroPaperPreviewProps } from "@/types/components";

export function HeroPaperPreview(props: HeroPaperPreviewProps) {
    const { isOpen, language, snippet, currentIndex, totalCount, isLoading, onStep, onClose } = props;

    return (
        <AnimatePresence>
            {isOpen && language && (
                <div className="pointer-events-none relative z-20 mx-auto max-w-container-max px-gutter pb-6 lg:absolute lg:inset-x-0 lg:bottom-6">
                    <motion.aside
                        initial={{ opacity: 0, y: 24, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 18, scale: 0.98 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        aria-label="Potongan kode dari kertas laci 3D"
                        className="pointer-events-auto ml-auto w-full max-w-xl overflow-hidden rounded-lg border border-border bg-background/95 shadow-2xl backdrop-blur-md"
                    >
                        <div className="flex items-center justify-between gap-2 border-b border-border bg-surface/85 px-4 py-2.5 font-mono text-xs">
                            <div className="flex items-center gap-2 truncate">
                                <FileCode2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                                <span className="truncate font-semibold text-foreground">
                                    {snippet ? snippet.title : `Laci ${getLanguageLabel(language)}`}
                                </span>
                                {totalCount > 1 && (
                                    <span className="shrink-0 text-muted-foreground">
                                        ({currentIndex + 1}/{totalCount})
                                    </span>
                                )}
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                                {totalCount > 1 && (
                                    <>
                                        <Button type="button" variant="ghost" size="icon-xs" onClick={() => onStep(-1)} aria-label="Kertas kode sebelumnya">
                                            <ChevronLeft className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button type="button" variant="ghost" size="icon-xs" onClick={() => onStep(1)} aria-label="Kertas kode berikutnya">
                                            <ChevronRight className="h-3.5 w-3.5" />
                                        </Button>
                                    </>
                                )}
                                <Button type="button" variant="outline" size="xs" onClick={onClose} className="ml-1 font-mono text-[11px]">
                                    <X className="h-3 w-3" />
                                    <span>Tutup</span>
                                </Button>
                            </div>
                        </div>

                        <div className="p-4">
                            {snippet?.code ? (
                                <div className="space-y-3">
                                    <div className="max-h-56 overflow-y-auto rounded-lg">
                                        <CodeBlockClient code={snippet.code} language={snippet.language} title={snippet.title} isPublic={snippet.is_public} />
                                    </div>
                                    <div className="flex items-center justify-between gap-2 font-mono text-xs text-muted-foreground">
                                        <span>{snippet.author?.username ? `@${snippet.author.username}` : getLanguageLabel(snippet.language)}</span>
                                        {snippet.slug && (
                                            <Link href={`/s/${snippet.slug}`} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                                                <span>Buka /s/{snippet.slug}</span>
                                                <ExternalLink className="h-3 w-3" />
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <p className="py-4 text-center font-mono text-xs text-muted-foreground">
                                    {isLoading ? "memuat potongan kode..." : `Belum ada snippet publik untuk ${getLanguageLabel(language)}.`}
                                </p>
                            )}
                        </div>
                    </motion.aside>
                </div>
            )}
        </AnimatePresence>
    );
}
