"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { BarChart3, FolderHeart, Plus, User as UserIcon, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DashboardVaultHeroProps } from "@/types/components";

const Cabinet3DCanvas = dynamic(
    () => import("@/components/3d/cabinet-3d-canvas").then((mod) => mod.Cabinet3DCanvas),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-full w-full items-center justify-center lg:justify-end lg:pr-[20%]">
                <span className="font-mono text-xs text-muted-foreground">memuat tampilan 3d...</span>
            </div>
        ),
    }
);

export function DashboardVaultHero(props: DashboardVaultHeroProps) {
    const { username, visibility, drawers, onSelectDrawer } = props;

    return (
        <section className="relative overflow-hidden border-b border-border">
            <div className="h-[260px] w-full sm:h-[300px] lg:absolute lg:inset-0 lg:h-full">
                <Cabinet3DCanvas layout="vault" drawers={drawers} activeDrawerId={visibility} onSelectDrawer={onSelectDrawer} />
            </div>

            <div className="pointer-events-none relative z-10 mx-auto flex max-w-container-max flex-col justify-center px-gutter py-6 lg:min-h-[360px] lg:py-10">
                <div className="pointer-events-auto max-w-xl space-y-5">
                    <div className="space-y-1.5">
                        <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                            ~/laci-saya{username ? ` · @${username}` : ""}
                        </span>
                        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                            Koleksi Snippet
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Klik laci 3D atau pilih filter di bawah untuk melihat snippet publik dan draft private Anda.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {drawers.map((drawer) => {
                            const isActive = visibility === drawer.id;
                            return (
                                <button
                                    key={drawer.id}
                                    type="button"
                                    onClick={() => onSelectDrawer(drawer.id)}
                                    className={cn(
                                        "inline-flex items-center gap-2 rounded-md border px-3 py-2 font-mono text-xs transition-colors",
                                        isActive
                                            ? "border-foreground bg-foreground text-background"
                                            : "border-border bg-background/85 text-muted-foreground backdrop-blur-xs hover:border-foreground/30 hover:text-foreground"
                                    )}
                                >
                                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: drawer.ledColor }} />
                                    <span>{drawer.label}</span>
                                    {typeof drawer.count === "number" && <span className="opacity-70">{drawer.count}</span>}
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <Button asChild>
                            <Link href="/snippets/new">
                                <Plus className="h-4 w-4" />
                                Simpan Snippet Baru
                            </Link>
                        </Button>
                        <Button asChild variant="outline">
                            <Link href="/dashboard/collections">
                                <FolderHeart className="h-4 w-4" />
                                Koleksi
                            </Link>
                        </Button>
                        <Button asChild variant="outline">
                            <Link href="/dashboard/teams">
                                <Users className="h-4 w-4" />
                                Tim
                            </Link>
                        </Button>
                        <Button asChild variant="outline">
                            <Link href="/dashboard/analytics">
                                <BarChart3 className="h-4 w-4" />
                                Analitik
                            </Link>
                        </Button>
                        {username && (
                            <Button asChild variant="outline">
                                <Link href={`/u/${username}`}>
                                    <UserIcon className="h-4 w-4" />
                                    Profil Publik
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
