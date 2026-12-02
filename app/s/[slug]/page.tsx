import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, GitFork, User as UserIcon } from "lucide-react";
import { SnippetCartridgeStage } from "@/components/3d/snippet-cartridge-stage";
import { CodeBlock } from "@/components/snippets/code-block";
import { ForkButton } from "@/components/snippets/fork-button";
import { ShareUrlButton } from "@/components/snippets/share-url-button";
import { getPublicSnippetBySlug } from "@/lib/public-snippets";
import { getLanguageLabel } from "@/lib/utils";
import type { RouteSlugParams } from "@/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({
    params,
}: RouteSlugParams): Promise<Metadata> {
    const { slug } = await params;

    try {
        const snippet = await getPublicSnippetBySlug(slug);
        if (!snippet) {
            return { title: "Snippet Tidak Ditemukan" };
        }
        return {
            title: snippet.title,
            description: snippet.description,
        };
    } catch {
        return { title: "Public Snippet" };
    }
}

export default async function PublicSnippetPage({ params }: RouteSlugParams) {
    const { slug } = await params;

    let snippet = null;
    try {
        snippet = await getPublicSnippetBySlug(slug);
    } catch {
        notFound();
    }

    if (!snippet) {
        notFound();
    }

    const formattedDate = new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
    }).format(new Date(snippet.created_at));

    const langLabel = getLanguageLabel(snippet.language);
    const lineCount = snippet.code.split(/\r?\n/).length;

    return (
        <main className="flex-1">
            {/* Open frameless 3D Code Cartridge header stage */}
            <section className="relative overflow-hidden border-b border-border">
                <div className="h-[240px] w-full sm:h-[280px] lg:absolute lg:inset-0 lg:h-full">
                    <SnippetCartridgeStage
                        variant="cartridge"
                        align="right"
                        cartridgeMeta={{
                            title: snippet.title,
                            language: langLabel,
                            slugLabel: snippet.slug ? `/s/${snippet.slug}` : "/s/public",
                            isPublic: snippet.is_public,
                            subtitle: snippet.author?.username
                                ? `@${snippet.author.username}`
                                : `${lineCount} baris`,
                        }}
                    />
                </div>

                <div className="pointer-events-none relative z-10 mx-auto max-w-container-max px-gutter py-6 lg:min-h-[340px] lg:py-10">
                    <div className="pointer-events-auto max-w-xl space-y-5">
                        <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
                            <Link
                                href="/#explore"
                                className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                                <span>indeks publik</span>
                            </Link>
                            <span className="text-border">/</span>
                            <span className="truncate">/s/{snippet.slug}</span>
                        </div>

                        <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                                <span className="inline-flex items-center gap-1.5 rounded border border-border bg-card/85 px-2.5 py-0.5 font-medium text-foreground backdrop-blur-xs">
                                    <span
                                        aria-hidden="true"
                                        className={`h-1.5 w-1.5 rounded-full ${
                                            snippet.is_public
                                                ? "bg-led-public"
                                                : "bg-led-private"
                                        }`}
                                    />
                                    {langLabel}
                                </span>
                                {snippet.forked_from && (
                                    <span className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 text-secondary-foreground">
                                        <GitFork className="h-3 w-3" />
                                        hasil fork
                                    </span>
                                )}
                            </div>

                            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
                                {snippet.title}
                            </h1>
                            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                                {snippet.description}
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                            {snippet.slug && <ShareUrlButton slug={snippet.slug} />}
                            <ForkButton
                                snippetId={snippet.id}
                                authorUsername={snippet.author?.username}
                                forkCount={snippet.fork_count}
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/80 pt-4 font-mono text-xs text-muted-foreground">
                            {snippet.author?.username && (
                                <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                                    <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
                                    @{snippet.author.username}
                                </span>
                            )}
                            <span className="inline-flex items-center gap-1.5">
                                <Calendar className="h-3.5 w-3.5" />
                                {formattedDate}
                            </span>
                            {snippet.tags && snippet.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1.5">
                                    {snippet.tags.map((tag) => (
                                        <span
                                            key={tag.id}
                                            className="rounded border border-border bg-card/80 px-2 py-0.5 text-[11px] text-muted-foreground"
                                        >
                                            #{tag.name}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Clean distraction-free Shiki SSR code showcase */}
            <section className="mx-auto w-full max-w-container-max px-gutter py-8 lg:py-10">
                <CodeBlock
                    code={snippet.code}
                    language={snippet.language}
                    title={snippet.title}
                    isPublic={snippet.is_public}
                />
            </section>
        </main>
    );
}
