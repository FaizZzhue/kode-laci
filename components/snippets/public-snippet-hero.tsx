import Link from "next/link";
import { ArrowLeft, Calendar, GitFork, User as UserIcon } from "lucide-react";
import { SnippetCartridgeStage } from "@/components/3d/snippet-cartridge-stage";
import { FavoriteButton } from "@/components/snippets/favorite-button";
import { ForkButton } from "@/components/snippets/fork-button";
import { ShareUrlButton } from "@/components/snippets/share-url-button";
import type { PublicSnippetHeroProps } from "@/types/components";

export function PublicSnippetHero({ snippet, langLabel, formattedDate, lineCount }: PublicSnippetHeroProps) {
    return (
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
                        subtitle: snippet.author?.username ? `@${snippet.author.username}` : `${lineCount} baris`,
                    }}
                />
            </div>

            <div className="pointer-events-none relative z-10 mx-auto max-w-container-max px-gutter py-6 lg:min-h-[340px] lg:py-10">
                <div className="pointer-events-auto max-w-xl space-y-5">
                    <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-muted-foreground">
                        <Link href="/#explore" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>indeks publik</span>
                        </Link>
                        <span className="text-border">/</span>
                        <span className="truncate">/s/{snippet.slug}</span>
                    </div>

                    <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                            <span className="inline-flex items-center gap-1.5 rounded border border-border bg-card/85 px-2.5 py-0.5 font-medium text-foreground backdrop-blur-xs">
                                <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${snippet.is_public ? "bg-led-public" : "bg-led-private"}`} />
                                {langLabel}
                            </span>
                            {snippet.forked_from && (
                                <span className="inline-flex items-center gap-1 rounded bg-secondary px-2 py-0.5 text-secondary-foreground">
                                    <GitFork className="h-3 w-3" />hasil fork
                                </span>
                            )}
                        </div>

                        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-4xl">{snippet.title}</h1>
                        <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">{snippet.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        {snippet.slug && <ShareUrlButton slug={snippet.slug} />}
                        <FavoriteButton snippetId={snippet.id} />
                        <ForkButton snippetId={snippet.id} authorUsername={snippet.author?.username} forkCount={snippet.fork_count} />
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border/80 pt-4 font-mono text-xs text-muted-foreground">
                        {snippet.author?.username && (
                            <Link href={`/u/${snippet.author.username}`} className="inline-flex items-center gap-1.5 font-medium text-foreground transition-colors hover:text-primary">
                                <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />@{snippet.author.username}
                            </Link>
                        )}
                        <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5" />{formattedDate}
                        </span>
                        {snippet.tags && snippet.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                                {snippet.tags.map((tag) => (
                                    <span key={tag.id} className="rounded border border-border bg-card/80 px-2 py-0.5 text-[11px] text-muted-foreground">
                                        #{tag.name}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
