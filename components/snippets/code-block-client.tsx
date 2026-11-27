"use client";

import { CodeBlockFrame } from "@/components/snippets/code-block-frame";
import { useShikiHighlight } from "@/hooks/use-shiki-highlight";
import type { CodeBlockProps } from "@/types/components";

/**
 * Client-side Shiki code block for instant inline expansion in the dashboard.
 */
export function CodeBlockClient({
    code,
    language,
    title,
    isPublic,
}: CodeBlockProps) {
    const highlightedHtml = useShikiHighlight(code, language);

    return (
        <CodeBlockFrame
            code={code}
            language={language}
            title={title}
            isPublic={isPublic}
            highlightedHtml={highlightedHtml}
        />
    );
}
