"use client";

import { useEffect, useState } from "react";
import type { BundledLanguage } from "shiki/bundle/web";
import { bundledLanguages, codeToHtml } from "shiki/bundle/web";

/**
 * Computes Shiki dual-theme HTML asynchronously in client components.
 */
export function useShikiHighlight(code: string, language: string): string | null {
    const requestKey = `${language.toLowerCase()}:${code}`;
    const [result, setResult] = useState<{ key: string; html: string } | null>(null);

    useEffect(() => {
        let isCancelled = false;
        const normalizedLang = language.toLowerCase();

        if (!(normalizedLang in bundledLanguages)) {
            return () => {
                isCancelled = true;
            };
        }

        codeToHtml(code, {
            lang: normalizedLang as BundledLanguage,
            themes: {
                light: "github-light",
                dark: "github-dark",
            },
        })
            .then((html) => {
                if (!isCancelled) {
                    setResult({ key: requestKey, html });
                }
            })
            .catch(() => {
                // Keep monospace fallback when client highlighting fails.
            });

        return () => {
            isCancelled = true;
        };
    }, [code, language, requestKey]);

    return result?.key === requestKey ? result.html : null;
}
