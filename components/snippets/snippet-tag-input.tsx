"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { SnippetTagInputProps } from "@/types/components";

export function SnippetTagInput({ tags, tagInput, onTagInputChange, onKeyDown, onAddTag, onRemoveTag }: SnippetTagInputProps) {
    return (
        <div className="space-y-2">
            <label htmlFor="snippet-tags" className="text-sm font-medium text-foreground">Tags (maksimal 10)</label>
            <div className="flex gap-2">
                <input
                    id="snippet-tags"
                    type="text"
                    maxLength={30}
                    value={tagInput}
                    onChange={(e) => onTagInputChange(e.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder="Ketik tag lalu tekan Enter (misal: react, hooks)"
                    className="flex-1 rounded-md border border-input bg-background px-3.5 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
                />
                <Button type="button" variant="outline" onClick={() => onAddTag(tagInput)} disabled={!tagInput.trim() || tags.length >= 10}>
                    <Plus className="h-4 w-4" />Tambah
                </Button>
            </div>
            {tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                    <AnimatePresence>
                        {tags.map((tag) => (
                            <motion.span
                                key={tag}
                                initial={{ opacity: 0, scale: 0.85 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.85 }}
                                transition={{ duration: 0.14 }}
                                className="inline-flex items-center gap-1 rounded border border-border bg-surface px-2.5 py-0.5 font-mono text-xs font-medium text-foreground"
                            >
                                #{tag}
                                <button
                                    type="button"
                                    onClick={() => onRemoveTag(tag)}
                                    aria-label={`Hapus tag ${tag}`}
                                    className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </motion.span>
                        ))}
                    </AnimatePresence>
                </div>
            )}
        </div>
    );
}
