"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Code2, FileCode, GitFork, Globe, Loader2, User as UserIcon } from "lucide-react";
import { AnalyticsCharts } from "@/components/dashboard/analytics-charts";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { extractApiError, fetchDashboardAnalytics } from "@/lib/snippet-api";
import type { DashboardAnalytics } from "@/types";

export default function AnalyticsPage() {
    const { user } = useAuth();
    const [data, setData] = useState<DashboardAnalytics | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        fetchDashboardAnalytics()
            .then((result) => { if (active) setData(result); })
            .catch((err) => { if (active) setError(extractApiError(err, "Gagal memuat analitik.")); })
            .finally(() => { if (active) setIsLoading(false); });
        return () => { active = false; };
    }, []);

    return (
        <main className="flex-1 bg-background">
            <section className="mx-auto max-w-container-max space-y-6 px-gutter py-8 lg:py-10">
                <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
                    <div className="space-y-1.5">
                        <Link href="/dashboard" className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground">
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>kembali ke laci saya</span>
                        </Link>
                        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                            Analitik Laci
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Ringkasan produktivitas, distribusi bahasa, dan dampak snippet publik Anda.
                        </p>
                    </div>

                    {user?.username && (
                        <Button asChild variant="outline" size="sm">
                            <Link href={`/u/${user.username}`}>
                                <UserIcon className="h-3.5 w-3.5" />
                                <span>Profil Publik (@{user.username})</span>
                            </Link>
                        </Button>
                    )}
                </div>

                {isLoading ? (
                    <div className="flex min-h-64 items-center justify-center rounded-lg border border-border bg-card/60">
                        <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin text-primary" />
                            <span>menghitung analitik...</span>
                        </div>
                    </div>
                ) : error || !data ? (
                    <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-8 text-center text-sm text-destructive">
                        {error ?? "Data analitik tidak tersedia."}
                    </div>
                ) : (
                    <>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="rounded-lg border border-border bg-card p-5">
                                <div className="flex items-center justify-between font-mono text-xs text-muted-foreground">
                                    <span>TOTAL SNIPPET</span>
                                    <Code2 className="h-4 w-4 text-primary" />
                                </div>
                                <p className="mt-2 font-display text-3xl font-bold text-foreground">{data.summary.totalSnippets}</p>
                                <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                                    {data.summary.forkedByMe} hasil fork
                                </p>
                            </div>

                            <div className="rounded-lg border border-border bg-card p-5">
                                <div className="flex items-center justify-between font-mono text-xs text-muted-foreground">
                                    <span>PUBLIK / PRIVATE</span>
                                    <Globe className="h-4 w-4 text-led-public" />
                                </div>
                                <p className="mt-2 font-display text-3xl font-bold text-foreground">
                                    {data.summary.publicSnippets} <span className="text-lg text-muted-foreground">/ {data.summary.privateSnippets}</span>
                                </p>
                                <p className="mt-1 font-mono text-[11px] text-muted-foreground">rasio visibilitas laci</p>
                            </div>

                            <div className="rounded-lg border border-border bg-card p-5">
                                <div className="flex items-center justify-between font-mono text-xs text-muted-foreground">
                                    <span>TOTAL BARIS KODE</span>
                                    <FileCode className="h-4 w-4 text-primary" />
                                </div>
                                <p className="mt-2 font-display text-3xl font-bold text-foreground">
                                    {data.summary.totalLinesOfCode.toLocaleString("id-ID")}
                                </p>
                                <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                                    lintas {data.summary.uniqueLanguages} bahasa
                                </p>
                            </div>

                            <div className="rounded-lg border border-border bg-card p-5">
                                <div className="flex items-center justify-between font-mono text-xs text-muted-foreground">
                                    <span>FORK DITERIMA</span>
                                    <GitFork className="h-4 w-4 text-primary" />
                                </div>
                                <p className="mt-2 font-display text-3xl font-bold text-foreground">{data.summary.totalForksReceived}</p>
                                <p className="mt-1 font-mono text-[11px] text-muted-foreground">salinan oleh pengguna lain</p>
                            </div>
                        </div>

                        <AnalyticsCharts data={data} />
                    </>
                )}
            </section>
        </main>
    );
}
