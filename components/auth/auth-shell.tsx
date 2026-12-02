"use client";

import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { KodeLaciLogo } from "@/components/brand/kodelaci-logo";
import type { AuthShellProps } from "@/types/components";

const SpatialArtifactCanvas = dynamic(
    () =>
        import("@/components/3d/spatial-artifact-canvas").then(
            (mod) => mod.SpatialArtifactCanvas
        ),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-full w-full items-center justify-center lg:justify-start lg:pl-[20%]">
                <span className="font-mono text-xs text-muted-foreground">
                    menyiapkan kunci 3d...
                </span>
            </div>
        ),
    }
);

export function AuthShell({
    eyebrow,
    title,
    subtitle,
    mode = "login",
    children,
}: AuthShellProps) {
    return (
        <main className="relative flex flex-1 flex-col justify-center overflow-hidden">
            {/* Open frameless 3D Vault Security Cylinder on the left studio space */}
            <div className="h-[240px] w-full sm:h-[280px] lg:absolute lg:inset-0 lg:h-full">
                <SpatialArtifactCanvas
                    variant="vault-lock"
                    align="left"
                    vaultMode={mode}
                />
            </div>

            <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-container-max flex-col justify-between gap-8 px-gutter py-6 lg:min-h-[calc(100vh-7.5rem)] lg:flex-row lg:items-center lg:py-12">
                {/* Subtle left architectural caption anchored beneath the open 3D vault lock */}
                <div className="hidden max-w-sm flex-col justify-end space-y-3 self-end pb-4 lg:flex">
                    <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                        <KodeLaciLogo className="h-4 w-4 text-foreground" />
                        <span>KODELACI / VAULT ACCESS</span>
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                        Sesi dilindungi cookie{" "}
                        <code className="rounded bg-secondary px-1 py-0.5 font-mono text-[11px] text-foreground">
                            HttpOnly
                        </code>{" "}
                        + JWT dengan scoping kepemilikan penuh di server.
                    </p>
                </div>

                {/* Right-aligned architectural form column */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.24 }}
                    className="pointer-events-auto w-full rounded-lg border border-border bg-card/95 p-6 backdrop-blur-sm sm:p-9 lg:ml-auto lg:max-w-[460px]"
                >
                    <div className="mb-6">
                        <span className="font-mono text-[11px] font-medium uppercase tracking-widest text-primary">
                            {eyebrow}
                        </span>
                        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground">
                            {title}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
                    </div>

                    {children}
                </motion.div>
            </div>
        </main>
    );
}
