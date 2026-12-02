"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Loader2, Search, X } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";
import { usePublicSnippets } from "@/hooks/use-snippets";
import { getLanguageLabel } from "@/lib/utils";

interface CommandSearchModalProps {
    isOpen: boolean;
    onClose: () => void;
}

function CommandSearchDialog({ onClose }: { onClose: () => void }) {
    const inputRef = useRef<HTMLInputElement | null>(null);
    const [query, setQuery] = useState("");
    const debouncedQuery = useDebounce(query.trim(), 220);

    const { snippets, isLoading } = usePublicSnippets({ q: debouncedQuery || undefined, limit: 8 });

    useEffect(() => {
        const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 40);
        const handleKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.clearTimeout(focusTimer);
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-16 sm:pt-24">
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={onClose}
                className="fixed inset-0 bg-background/60 backdrop-blur-xs"
            />

            <motion.div
                role="dialog"
                aria-modal="true"
                aria-label="Pencarian cepat snippet"
                initial={{ opacity: 0, y: -12, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 w-full max-w-xl overflow-hidden rounded-lg border border-border bg-card/95 shadow-2xl backdrop-blur-md"
            >
                <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
                    <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <input
                        ref={inputRef}
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Cari judul, bahasa, tag, atau potongan kode..."
                        aria-label="Cari snippet publik"
                        className="w-full bg-transparent font-mono text-xs text-foreground placeholder:text-muted-foreground focus:outline-none sm:text-sm"
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery("")}
                            aria-label="Bersihkan kata kunci"
                            className="rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Tutup pencarian"
                        className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground hover:text-foreground"
                    >
                        ESC
                    </button>
                </div>

                <div className="max-h-[60vh] overflow-y-auto p-2">
                    {isLoading ? (
                        <div className="flex items-center justify-center gap-2 py-10 font-mono text-xs text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                            <span>mencari snippet...</span>
                        </div>
                    ) : snippets.length === 0 ? (
                        <div className="py-10 text-center font-mono text-xs text-muted-foreground">
                            {debouncedQuery ? `Tidak ada snippet yang cocok untuk "${debouncedQuery}".` : "Belum ada snippet publik."}
                        </div>
                    ) : (
                        <ul className="space-y-1">
                            {snippets.map((snippet) => (
                                <li key={snippet.id}>
                                    <Link
                                        href={snippet.slug ? `/s/${snippet.slug}` : "/#explore"}
                                        onClick={onClose}
                                        className="group flex items-start justify-between gap-3 rounded-md px-3 py-2.5 transition-colors hover:bg-accent/70"
                                    >
                                        <div className="min-w-0 flex-1 space-y-0.5">
                                            <div className="flex items-center gap-2">
                                                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-led-public" />
                                                <span className="truncate font-display text-sm font-semibold text-foreground group-hover:text-primary">
                                                    {snippet.title}
                                                </span>
                                            </div>
                                            <p className="line-clamp-1 text-xs text-muted-foreground">{snippet.description}</p>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-muted-foreground">
                                            <span className="rounded border border-border bg-surface px-1.5 py-0.5 text-foreground">
                                                {getLanguageLabel(snippet.language)}
                                            </span>
                                            <ArrowUpRight className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="flex items-center justify-between border-t border-border bg-surface/60 px-4 py-2 font-mono text-[11px] text-muted-foreground">
                    <span>{debouncedQuery ? `Hasil untuk "${debouncedQuery}"` : "Snippet publik terbaru"}</span>
                    <span>Tekan / atau Ctrl+K</span>
                </div>
            </motion.div>
        </div>
    );
}

export function CommandSearchModal({ isOpen, onClose }: CommandSearchModalProps) {
    return (
        <AnimatePresence>
            {isOpen && <CommandSearchDialog onClose={onClose} />}
        </AnimatePresence>
    );
}
