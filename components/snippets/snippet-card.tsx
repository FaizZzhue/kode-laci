"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
    AnimatePresence,
    motion,
    useMotionTemplate,
    useMotionValue,
    useReducedMotion,
    useSpring,
    useTransform,
} from "framer-motion";
import {
    Calendar,
    ChevronDown,
    ChevronUp,
    ExternalLink,
    GitFork,
    Globe,
    Lock,
    Pencil,
    Trash2,
} from "lucide-react";
import { CodeBlockClient } from "@/components/snippets/code-block-client";
import { CopyButton } from "@/components/snippets/copy-button";
import { ForkButton } from "@/components/snippets/fork-button";
import { ShareUrlButton } from "@/components/snippets/share-url-button";
import { Button } from "@/components/ui/button";
import { SNIPPET_CARD_SPRING } from "@/constants/reactbits";
import { cn, formatSnippetDate, getCodePreview, getLanguageLabel } from "@/lib/utils";
import type { SnippetCardProps } from "@/types/components";

/**
 * Architectural snippet entry with restrained 3D perspective tilt, machined rim sheen,
 * bidirectional 3D rack highlight sync, and inline Shiki expansion for the owner vault.
 */
export function SnippetCard({
    snippet,
    mode,
    onDelete,
    isDeleting = false,
    onTagClick,
    isExpanded = false,
    onToggleExpand,
    isHighlighted = false,
    onHoverChange,
    index = 0,
}: SnippetCardProps) {
    const [confirmingDelete, setConfirmingDelete] = useState(false);
    const cardRef = useRef<HTMLDivElement | null>(null);
    const shouldReduceMotion = useReducedMotion();

    const publicHref = snippet.slug ? `/s/${snippet.slug}` : null;
    const codePreview = getCodePreview(snippet.code, 4);

    const mouseX = useMotionValue(0.5);
    const mouseY = useMotionValue(0.5);
    const tiltEnabled = !shouldReduceMotion && !isExpanded;

    const rawRotateX = useTransform(mouseY, [0, 1], [4.5, -4.5]);
    const rawRotateY = useTransform(mouseX, [0, 1], [-4.5, 4.5]);
    const rotateX = useSpring(rawRotateX, SNIPPET_CARD_SPRING);
    const rotateY = useSpring(rawRotateY, SNIPPET_CARD_SPRING);
    const sheenOpacity = useSpring(0, SNIPPET_CARD_SPRING);

    const sheenX = useTransform(mouseX, [0, 1], [0, 100]);
    const sheenY = useTransform(mouseY, [0, 1], [0, 100]);
    const sheenBg = useMotionTemplate`radial-gradient(280px circle at ${sheenX}% ${sheenY}%, color-mix(in srgb, var(--primary) 11%, transparent), transparent 65%)`;

    function handleMouseMove(event: React.MouseEvent<HTMLDivElement>) {
        if (!tiltEnabled || !cardRef.current) return;
        const rect = cardRef.current.getBoundingClientRect();
        const relX = Math.min(Math.max((event.clientX - rect.left) / (rect.width || 1), 0), 1);
        const relY = Math.min(Math.max((event.clientY - rect.top) / (rect.height || 1), 0), 1);
        mouseX.set(relX);
        mouseY.set(relY);
    }

    function handleMouseEnter() {
        onHoverChange?.(snippet.id);
        if (tiltEnabled) {
            sheenOpacity.set(1);
        }
    }

    function handleMouseLeave() {
        onHoverChange?.(null);
        mouseX.set(0.5);
        mouseY.set(0.5);
        sheenOpacity.set(0);
    }

    return (
        <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className="h-full [perspective:1100px]"
        >
            <motion.article
                layout
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 16, rotateX: 6 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{
                    duration: 0.28,
                    delay: Math.min(index * 0.035, 0.18),
                    ease: [0.22, 1, 0.36, 1],
                }}
                style={{
                    rotateX: tiltEnabled ? rotateX : 0,
                    rotateY: tiltEnabled ? rotateY : 0,
                }}
                className={cn(
                    "group relative flex h-full flex-col justify-between overflow-hidden rounded-lg border bg-card p-5 transition-colors [transform-style:preserve-3d]",
                    isHighlighted
                        ? "border-primary/80 ring-1 ring-primary/35"
                        : "border-border hover:border-foreground/35"
                )}
            >
                {/* Subtle machined metallic sheen following pointer */}
                <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0"
                    style={{
                        opacity: tiltEnabled ? sheenOpacity : 0,
                        background: sheenBg,
                    }}
                />

                {/* Top active sync hairline when corresponding 3D rack cartridge is focused */}
                <div
                    aria-hidden="true"
                    className={cn(
                        "pointer-events-none absolute inset-x-0 top-0 h-0.5 transition-opacity duration-200",
                        snippet.is_public ? "bg-led-public" : "bg-led-private",
                        isHighlighted ? "opacity-100" : "opacity-0 group-hover:opacity-70"
                    )}
                />

                <div className="relative z-10">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-foreground">
                            <span
                                aria-hidden="true"
                                className={cn(
                                    "h-1.5 w-1.5 rounded-full transition-transform duration-200 group-hover:scale-125",
                                    snippet.is_public ? "bg-led-public" : "bg-led-private"
                                )}
                            />
                            {getLanguageLabel(snippet.language)}
                        </span>

                        <div className="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
                            {snippet.forked_from && (
                                <span
                                    className="inline-flex items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-secondary-foreground"
                                    title="Hasil fork dari snippet publik"
                                >
                                    <GitFork className="h-3 w-3" />
                                    fork
                                </span>
                            )}
                            {mode === "owner" && (
                                <span
                                    className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                        snippet.is_public
                                            ? "text-emerald-700 dark:text-emerald-400"
                                            : "text-amber-700 dark:text-amber-400"
                                    }`}
                                >
                                    {snippet.is_public ? (
                                        <>
                                            <Globe className="h-3 w-3" />
                                            publik
                                        </>
                                    ) : (
                                        <>
                                            <Lock className="h-3 w-3" />
                                            private
                                        </>
                                    )}
                                </span>
                            )}
                        </div>
                    </div>

                    <h3 className="font-display mb-1.5 text-base font-semibold tracking-tight text-foreground">
                        {mode === "public" && publicHref ? (
                            <Link
                                href={publicHref}
                                className="transition-colors group-hover:text-primary"
                            >
                                {snippet.title}
                            </Link>
                        ) : onToggleExpand ? (
                            <button
                                type="button"
                                onClick={() => onToggleExpand(snippet.id)}
                                className="text-left transition-colors group-hover:text-primary"
                            >
                                {snippet.title}
                            </button>
                        ) : (
                            <Link
                                href={`/snippets/${snippet.id}/edit`}
                                className="transition-colors group-hover:text-primary"
                            >
                                {snippet.title}
                            </Link>
                        )}
                    </h3>

                    <p className="mb-3.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                        {snippet.description}
                    </p>

                    {!isExpanded && codePreview && (
                        <pre className="mb-3.5 max-h-24 overflow-hidden border-l-2 border-border bg-surface/75 px-3 py-2 font-mono text-[11px] leading-relaxed text-muted-foreground transition-all duration-200 group-hover:border-primary/70 group-hover:bg-surface">
                            <code>{codePreview}</code>
                        </pre>
                    )}

                    {snippet.tags && snippet.tags.length > 0 && (
                        <div className="mb-4 flex flex-wrap gap-1.5">
                            {snippet.tags.map((tag) =>
                                onTagClick ? (
                                    <button
                                        key={tag.id}
                                        type="button"
                                        onClick={() => onTagClick(tag.slug)}
                                        className="rounded border border-border bg-surface/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                                    >
                                        #{tag.name}
                                    </button>
                                ) : (
                                    <span
                                        key={tag.id}
                                        className="rounded border border-border bg-surface/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
                                    >
                                        #{tag.name}
                                    </span>
                                )
                            )}
                        </div>
                    )}
                </div>

                <AnimatePresence initial={false}>
                    {isExpanded && snippet.code && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.2 }}
                            className="relative z-10 mb-4 overflow-hidden"
                        >
                            <div className="space-y-2.5 pt-1">
                                <CodeBlockClient
                                    code={snippet.code}
                                    language={snippet.language}
                                    title={snippet.title}
                                    isPublic={snippet.is_public}
                                />
                                <div className="flex flex-wrap items-center justify-end gap-2">
                                    {publicHref && snippet.is_public && (
                                        <Button asChild variant="outline" size="xs">
                                            <Link href={publicHref}>
                                                <ExternalLink className="h-3 w-3" />
                                                Halaman Publik
                                            </Link>
                                        </Button>
                                    )}
                                    <Button asChild size="xs">
                                        <Link href={`/snippets/${snippet.id}/edit`}>
                                            <Pencil className="h-3 w-3" />
                                            Edit Snippet
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                <div className="relative z-10 flex min-h-8 flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                    <div className="flex items-center gap-2.5 truncate font-mono text-[11px]">
                        {mode === "public" && snippet.author?.username && (
                            <span className="font-medium text-foreground">
                                @{snippet.author.username}
                            </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatSnippetDate(snippet.created_at)}
                        </span>
                    </div>

                    {mode === "public" ? (
                        <div className="flex items-center gap-1">
                            {snippet.code && <CopyButton text={snippet.code} compact />}
                            <ForkButton
                                snippetId={snippet.id}
                                authorUsername={snippet.author?.username}
                                compact
                            />
                            {publicHref && (
                                <Button asChild variant="outline" size="xs">
                                    <Link href={publicHref} className="font-mono text-[11px]">
                                        <span>Buka</span>
                                        <ExternalLink className="h-3 w-3" />
                                    </Link>
                                </Button>
                            )}
                        </div>
                    ) : (
                        <AnimatePresence mode="wait" initial={false}>
                            {confirmingDelete && onDelete ? (
                                <motion.div
                                    key="confirm-delete"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.12 }}
                                    className="flex items-center gap-1"
                                >
                                    <span className="font-mono text-[11px] text-destructive">
                                        Hapus?
                                    </span>
                                    <Button
                                        type="button"
                                        variant="destructive"
                                        size="xs"
                                        disabled={isDeleting}
                                        onClick={() => onDelete(snippet.id)}
                                    >
                                        Ya
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="xs"
                                        disabled={isDeleting}
                                        onClick={() => setConfirmingDelete(false)}
                                    >
                                        Batal
                                    </Button>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="actions"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 0.12 }}
                                    className="flex items-center gap-1"
                                >
                                    {onToggleExpand && snippet.code && (
                                        <Button
                                            type="button"
                                            variant={isExpanded ? "secondary" : "ghost"}
                                            size="xs"
                                            onClick={() => onToggleExpand(snippet.id)}
                                            className="font-mono text-[11px]"
                                            aria-expanded={isExpanded}
                                        >
                                            {isExpanded ? (
                                                <>
                                                    <ChevronUp className="h-3 w-3" />
                                                    Tutup
                                                </>
                                            ) : (
                                                <>
                                                    <ChevronDown className="h-3 w-3" />
                                                    Baca
                                                </>
                                            )}
                                        </Button>
                                    )}
                                    {snippet.is_public && snippet.slug && (
                                        <ShareUrlButton slug={snippet.slug} compact />
                                    )}
                                    {publicHref && (
                                        <Button
                                            asChild
                                            variant="ghost"
                                            size="icon-xs"
                                            title="Buka halaman publik"
                                        >
                                            <Link
                                                href={publicHref}
                                                aria-label="Buka halaman publik snippet"
                                            >
                                                <ExternalLink className="h-3.5 w-3.5" />
                                            </Link>
                                        </Button>
                                    )}
                                    <Button
                                        asChild
                                        variant="ghost"
                                        size="icon-xs"
                                        title="Edit snippet"
                                    >
                                        <Link
                                            href={`/snippets/${snippet.id}/edit`}
                                            aria-label="Edit snippet"
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                        </Link>
                                    </Button>
                                    {onDelete && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-xs"
                                            disabled={isDeleting}
                                            onClick={() => setConfirmingDelete(true)}
                                            aria-label="Hapus snippet"
                                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    )}
                                </motion.div>
                            )}
                        </AnimatePresence>
                    )}
                </div>
            </motion.article>
        </div>
    );
}
