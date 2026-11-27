import { bundledLanguages, codeToHtml } from "shiki";
import { CodeBlockFrame } from "@/components/snippets/code-block-frame";
import type { CodeBlockProps } from "@/types/components";

/**
 * Server-rendered Shiki code block synchronized with light/dark CSS themes.
 */
export async function CodeBlock({
    code,
    language,
    title,
    isPublic,
}: CodeBlockProps) {
    const normalizedLang = language.toLowerCase();
    const isSupported = normalizedLang in bundledLanguages;

    let highlightedHtml: string | null = null;
    if (isSupported) {
        try {
            highlightedHtml = await codeToHtml(code, {
                lang: normalizedLang,
                themes: {
                    light: "github-light",
                    dark: "github-dark",
                },
            });
        } catch {
            highlightedHtml = null;
        }
    }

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
