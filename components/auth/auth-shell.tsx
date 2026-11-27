"use client";

import { motion } from "framer-motion";
import { KodeLaciLogo } from "@/components/brand/kodelaci-logo";
import type { AuthShellProps } from "@/types/components";

export function AuthShell({ eyebrow, title, subtitle, children }: AuthShellProps) {
    return (
        <main className="flex flex-1 items-center justify-center px-gutter py-12">
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24 }}
                className="grid w-full max-w-4xl overflow-hidden rounded-lg border border-border bg-card lg:grid-cols-[0.92fr_1.08fr]"
            >
                <div className="hidden flex-col justify-between border-r border-border bg-surface/65 p-8 lg:flex">
                    <div className="space-y-6">
                        <div className="inline-flex items-center gap-2 font-mono text-xs text-muted-foreground">
                            <KodeLaciLogo className="h-4 w-4 text-foreground" />
                            <span>KODELACI / VAULT ACCESS</span>
                        </div>

                        <div className="space-y-2.5">
                            <h2 className="font-display text-2xl font-bold tracking-tight text-foreground">
                                Simpan sekali. Tarik ulang dalam milidetik.
                            </h2>
                            <p className="text-sm leading-relaxed text-muted-foreground">
                                Laci khusus untuk potongan kode yang terlalu sering dipakai ulang,
                                namun terlalu ringkas untuk dibuatkan repository baru.
                            </p>
                        </div>
                    </div>

                    <div className="space-y-2 border-t border-border pt-5 font-mono text-xs">
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>session.http</span>
                            <span className="text-led-public">HttpOnly · JWT</span>
                        </div>
                        <pre className="overflow-x-auto text-[11px] leading-5 text-foreground">
                            <code>{`GET /api/snippets?q=reac&visibility=all`}</code>
                        </pre>
                    </div>
                </div>

                <div className="p-6 sm:p-10">
                    <div className="mb-6">
                        <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-primary">
                            {eyebrow}
                        </span>
                        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-foreground">
                            {title}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
                    </div>

                    {children}
                </div>
            </motion.div>
        </main>
    );
}
