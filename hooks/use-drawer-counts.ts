"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchSnippetsList } from "@/lib/snippet-api";
import type { Snippet } from "@/types";
import type { CabinetDrawerConfig, DrawerCountMode } from "@/types/reactbits";

/**
 * Fetches an unfiltered snippet index and projects real counts onto 3D cabinet drawers.
 */
export function useDrawerCounts(
    endpoint: "/public/snippets" | "/snippets",
    baseDrawers: readonly CabinetDrawerConfig[],
    mode: DrawerCountMode
) {
    const [reloadTick, setReloadTick] = useState(0);
    const [indexSnippets, setIndexSnippets] = useState<Snippet[]>([]);
    const [totalCount, setTotalCount] = useState<number | null>(null);

    useEffect(() => {
        let active = true;

        fetchSnippetsList(endpoint, {
            visibility: endpoint === "/snippets" ? "all" : undefined,
            page: 1,
            limit: 50,
        })
            .then((res) => {
                if (!active) return;
                setIndexSnippets(res.data?.snippets ?? []);
                setTotalCount(res.meta?.total ?? null);
            })
            .catch(() => {
                // Keep drawers interactive without count badges when offline/unavailable.
            });

        return () => {
            active = false;
        };
    }, [endpoint, reloadTick]);

    const drawers = useMemo(() => {
        if (totalCount === null) {
            return baseDrawers;
        }

        return baseDrawers.map((drawer) => {
            let count = 0;
            if (mode === "language") {
                count = indexSnippets.filter(
                    (item) => item.language.toLowerCase() === drawer.id
                ).length;
            } else if (drawer.id === "all") {
                count = totalCount;
            } else if (drawer.id === "public") {
                count = indexSnippets.filter((item) => item.is_public).length;
            } else if (drawer.id === "private") {
                count = indexSnippets.filter((item) => !item.is_public).length;
            }

            return {
                ...drawer,
                count,
            };
        });
    }, [baseDrawers, indexSnippets, mode, totalCount]);

    const refetchCounts = useCallback(() => {
        setReloadTick((n) => n + 1);
    }, []);

    return { drawers, refetchCounts };
}
