"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { GitFork, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { extractApiError, forkSnippet } from "@/lib/snippet-api";
import type { ForkButtonProps } from "@/types/components";

export function ForkButton({
    snippetId,
    authorUsername,
    forkCount = 0,
    compact = false,
}: ForkButtonProps) {
    const router = useRouter();
    const { user, isAuthenticated } = useAuth();
    const [isForking, setIsForking] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isOwner = !!user && !!authorUsername && user.username === authorUsername;

    async function handleFork() {
        setError(null);

        if (!isAuthenticated) {
            router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
            return;
        }

        setIsForking(true);
        try {
            const forked = await forkSnippet(snippetId);
            router.push(`/snippets/${forked.id}/edit`);
        } catch (err) {
            setError(extractApiError(err, "Gagal melakukan fork snippet."));
        } finally {
            setIsForking(false);
        }
    }

    return (
        <div className="flex flex-col items-end gap-1">
            <motion.div whileTap={{ scale: 0.97 }}>
                <Button
                    type="button"
                    variant={compact ? "ghost" : "outline"}
                    size={compact ? "xs" : "sm"}
                    onClick={handleFork}
                    disabled={isForking || isOwner}
                    title={
                        error ??
                        (isOwner
                            ? "Tidak dapat melakukan fork snippet milik sendiri"
                            : "Fork ke laci pribadi")
                    }
                    className={compact ? "font-mono text-[11px]" : undefined}
                >
                    {isForking ? (
                        <Loader2 className={compact ? "h-3 w-3 animate-spin" : "h-3.5 w-3.5 animate-spin"} />
                    ) : (
                        <GitFork
                            className={
                                compact
                                    ? "h-3 w-3 text-primary"
                                    : "h-3.5 w-3.5 text-primary"
                            }
                        />
                    )}
                    <span>
                        {isOwner
                            ? compact
                                ? "Milikmu"
                                : "Milik Anda"
                            : compact
                              ? "Fork"
                              : "Fork ke Laci"}
                    </span>
                    {!compact && (
                        <span className="ml-0.5 rounded bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-secondary-foreground">
                            {forkCount}
                        </span>
                    )}
                </Button>
            </motion.div>
            {error && !compact && <p className="text-xs text-destructive">{error}</p>}
            {error && compact && (
                <p className="font-mono text-[10px] text-destructive">{error}</p>
            )}
        </div>
    );
}
