import Link from "next/link";
import { ArrowLeft, Calendar, Code2, GitFork, Layers } from "lucide-react";
import { SnippetCartridgeStage } from "@/components/3d/snippet-cartridge-stage";
import { getLanguageLabel } from "@/lib/utils";
import type { PublicProfileData } from "@/types";

interface UserProfileHeroProps {
    profile: PublicProfileData;
}

export function UserProfileHero({ profile }: UserProfileHeroProps) {
    const { user, stats } = profile;
    const joinedDate = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date(user.created_at));
    const topLang = stats.topLanguages[0] ? getLanguageLabel(stats.topLanguages[0].language) : "Multi-bahasa";

    return (
        <section className="relative overflow-hidden border-b border-border">
            <div className="h-[220px] w-full sm:h-[260px] lg:absolute lg:inset-0 lg:h-full">
                <SnippetCartridgeStage
                    variant="cartridge"
                    align="right"
                    cartridgeMeta={{
                        title: `@${user.username}`,
                        language: topLang,
                        slugLabel: `/u/${user.username}`,
                        isPublic: true,
                        subtitle: `${stats.publicCount} publik`,
                    }}
                />
            </div>

            <div className="pointer-events-none relative z-10 mx-auto max-w-container-max px-gutter py-6 lg:min-h-[300px] lg:py-10">
                <div className="pointer-events-auto max-w-xl space-y-5">
                    <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
                        <Link href="/#explore" className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground">
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>indeks publik</span>
                        </Link>
                        <span className="text-border">/</span>
                        <span>/u/{user.username}</span>
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-border bg-card font-display text-xl font-bold uppercase text-primary">
                            {user.username.slice(0, 2)}
                        </div>
                        <div>
                            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                                @{user.username}
                            </h1>
                            <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
                                <Calendar className="h-3.5 w-3.5" />
                                <span>Bergabung {joinedDate}</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border/80 pt-4 font-mono text-xs">
                        <span className="inline-flex items-center gap-1.5 text-foreground">
                            <Code2 className="h-3.5 w-3.5 text-primary" />
                            <strong>{stats.publicCount}</strong>
                            <span className="text-muted-foreground">snippet publik</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-foreground">
                            <Layers className="h-3.5 w-3.5 text-primary" />
                            <strong>{stats.languageCount}</strong>
                            <span className="text-muted-foreground">bahasa</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-foreground">
                            <GitFork className="h-3.5 w-3.5 text-primary" />
                            <strong>{stats.totalForksReceived}</strong>
                            <span className="text-muted-foreground">fork diterima</span>
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
}
