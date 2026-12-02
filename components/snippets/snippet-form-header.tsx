"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getLanguageLabel } from "@/lib/utils";
import type { SnippetFormHeaderProps } from "@/types/components";

const SpatialArtifactCanvas = dynamic(
    () => import("@/components/3d/spatial-artifact-canvas").then((mod) => mod.SpatialArtifactCanvas),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-full w-full items-center justify-center lg:justify-end lg:pr-[18%]">
                <span className="font-mono text-xs text-muted-foreground">memuat pratinjau 3d...</span>
            </div>
        ),
    }
);

export function SnippetFormHeader(props: SnippetFormHeaderProps) {
    const { heading, subheading, title, language, isPublic, publicSlug, previewSlug, lineCount } = props;
    const activeSlugLabel = isPublic ? `/s/${publicSlug ?? previewSlug}` : "DRAFT PRIVATE";

    return (
        <section className="relative overflow-hidden border-b border-border">
            <div className="h-[220px] w-full sm:h-[260px] lg:absolute lg:inset-0 lg:h-full">
                <SpatialArtifactCanvas
                    variant="cartridge"
                    align="right"
                    cartridgeMeta={{
                        title: title || heading,
                        language: getLanguageLabel(language),
                        slugLabel: activeSlugLabel,
                        isPublic,
                        subtitle: `${lineCount} baris`,
                    }}
                />
            </div>

            <div className="pointer-events-none relative z-10 mx-auto max-w-container-max px-gutter py-6 lg:min-h-[290px] lg:py-9">
                <div className="pointer-events-auto max-w-xl space-y-4">
                    <Link href="/dashboard" className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground">
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>kembali ke laci</span>
                    </Link>

                    <div>
                        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{heading}</h1>
                        {subheading && <p className="mt-1 text-sm text-muted-foreground">{subheading}</p>}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
                        <span className="inline-flex items-center gap-1.5 rounded border border-border bg-card/85 px-2.5 py-1 text-foreground backdrop-blur-xs">
                            <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${isPublic ? "bg-led-public" : "bg-led-private"}`} />
                            {isPublic ? "Publik" : "Private"}
                        </span>
                        <span className="text-muted-foreground">{getLanguageLabel(language)} · {lineCount} baris</span>
                        {isPublic && publicSlug && (
                            <Link href={`/s/${publicSlug}`} className="inline-flex items-center gap-1 text-accent-code hover:underline">
                                <span>/s/{publicSlug}</span>
                                <ExternalLink className="h-3 w-3" />
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
