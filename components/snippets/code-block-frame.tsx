import { CopyButton } from "@/components/snippets/copy-button";
import { getLanguageLabel } from "@/lib/utils";
import type { CodeBlockFrameProps } from "@/types/components";

/**
 * Shared frame presenting highlighted Shiki HTML (or monospace fallback),
 * language pill, emerald/amber cabinet LED visibility badge, and copy action.
 */
export function CodeBlockFrame({
    code,
    language,
    title,
    isPublic,
    highlightedHtml,
}: CodeBlockFrameProps) {
    const lineCount = code.split(/\r?\n/).length;

    return (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs text-muted-foreground">
                    <span className="rounded border border-border bg-card px-2 py-0.5 font-semibold text-foreground">
                        {getLanguageLabel(language)}
                    </span>
                    {typeof isPublic === "boolean" && (
                        <span
                            className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-[11px] font-medium ${
                                isPublic
                                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                    : "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                            }`}
                        >
                            <span
                                aria-hidden="true"
                                className={`h-1.5 w-1.5 rounded-full ${
                                    isPublic
                                        ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)]"
                                        : "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]"
                                }`}
                            />
                            {isPublic ? "Public" : "Private Vault"}
                        </span>
                    )}
                    {title && (
                        <span className="hidden max-w-xs truncate sm:inline">{title}</span>
                    )}
                    <span className="text-border">·</span>
                    <span>{lineCount} baris</span>
                </div>
                <CopyButton text={code} />
            </div>

            {highlightedHtml ? (
                <div
                    className="overflow-x-auto p-5 font-mono text-[13px] leading-6 [&>pre]:m-0 [&>pre]:bg-transparent!"
                    dangerouslySetInnerHTML={{ __html: highlightedHtml }}
                />
            ) : (
                <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-6 text-foreground">
                    <code>{code}</code>
                </pre>
            )}
        </div>
    );
}
