"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { fetchFavorites, toggleFavoriteSnippet } from "@/lib/post-mvp-api";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
    snippetId: string;
}

export function FavoriteButton({ snippetId }: FavoriteButtonProps) {
    const { isAuthenticated } = useAuth();
    const router = useRouter();
    const [favorited, setFavorited] = useState(false);
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        if (!isAuthenticated) return;
        let active = true;
        fetchFavorites()
            .then((data) => { if (active) setFavorited(data.ids.includes(snippetId)); })
            .catch(() => { /* Ignore if favorites table is not yet migrated */ });
        return () => { active = false; };
    }, [isAuthenticated, snippetId]);

    async function handleToggle() {
        if (!isAuthenticated) {
            router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
            return;
        }
        setBusy(true);
        try {
            const next = await toggleFavoriteSnippet(snippetId, favorited);
            setFavorited(next);
        } finally {
            setBusy(false);
        }
    }

    return (
        <Button type="button" variant="outline" size="sm" onClick={handleToggle} disabled={busy}>
            {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
                <Star className={cn("h-3.5 w-3.5", favorited ? "fill-amber-400 text-amber-500" : "")} />
            )}
            <span>{favorited ? "Difavoritkan" : "Favorit"}</span>
        </Button>
    );
}
