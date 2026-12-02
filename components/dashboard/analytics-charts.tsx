"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ExternalLink, GitFork } from "lucide-react";
import { getLanguageLabel } from "@/lib/utils";
import type { DashboardAnalytics } from "@/types";

interface AnalyticsChartsProps {
    data: DashboardAnalytics;
}

export function AnalyticsCharts({ data }: AnalyticsChartsProps) {
    const maxMonthly = Math.max(...data.monthlyActivity.map((m) => m.count), 1);
    const totalSnippets = Math.max(data.summary.totalSnippets, 1);

    return (
        <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-border bg-card p-5">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-foreground">Aktivitas 6 Bulan Terakhir</h2>
                    <span className="font-mono text-xs text-muted-foreground">snippet / bulan</span>
                </div>

                <div className="flex h-44 items-end gap-3 pt-4">
                    {data.monthlyActivity.map((point, idx) => {
                        const pct = Math.max((point.count / maxMonthly) * 100, point.count > 0 ? 12 : 4);
                        return (
                            <div key={point.month} className="flex flex-1 flex-col items-center gap-2">
                                <span className="font-mono text-[11px] font-medium text-foreground">{point.count}</span>
                                <div className="flex h-28 w-full items-end rounded bg-surface/80 p-1">
                                    <motion.div
                                        initial={{ height: 0 }}
                                        animate={{ height: `${pct}%` }}
                                        transition={{ duration: 0.45, delay: idx * 0.05 }}
                                        className={`w-full rounded-xs ${point.count > 0 ? "bg-primary" : "bg-border"}`}
                                    />
                                </div>
                                <span className="font-mono text-[10px] text-muted-foreground">{point.label}</span>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="rounded-lg border border-border bg-card p-5">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-foreground">Distribusi Bahasa</h2>
                    <span className="font-mono text-xs text-muted-foreground">{data.summary.uniqueLanguages} bahasa</span>
                </div>

                {data.languages.length === 0 ? (
                    <p className="py-10 text-center font-mono text-xs text-muted-foreground">Belum ada data bahasa.</p>
                ) : (
                    <div className="space-y-3">
                        {data.languages.slice(0, 7).map((item, idx) => {
                            const pct = Math.round((item.count / totalSnippets) * 100);
                            return (
                                <div key={item.language} className="space-y-1">
                                    <div className="flex items-center justify-between font-mono text-xs">
                                        <span className="font-medium text-foreground">{getLanguageLabel(item.language)}</span>
                                        <span className="text-muted-foreground">{item.count} ({pct}%)</span>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-surface">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${Math.max(pct, 4)}%` }}
                                            transition={{ duration: 0.45, delay: idx * 0.04 }}
                                            className="h-full rounded-full bg-primary"
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            <div className="rounded-lg border border-border bg-card p-5">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-foreground">Tag Teratas</h2>
                    <span className="font-mono text-xs text-muted-foreground">top 10</span>
                </div>

                {data.topTags.length === 0 ? (
                    <p className="py-6 text-center font-mono text-xs text-muted-foreground">Belum ada tag yang digunakan.</p>
                ) : (
                    <div className="flex flex-wrap gap-2">
                        {data.topTags.map((tag) => (
                            <span key={tag.slug} className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-2.5 py-1 font-mono text-xs text-foreground">
                                <span>#{tag.name}</span>
                                <span className="rounded bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground">{tag.count}</span>
                            </span>
                        ))}
                    </div>
                )}
            </div>

            <div className="rounded-lg border border-border bg-card p-5">
                <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-base font-semibold text-foreground">Snippet Paling Banyak Di-fork</h2>
                    <span className="font-mono text-xs text-muted-foreground">{data.summary.totalForksReceived} total fork</span>
                </div>

                {data.topForkedSnippets.length === 0 ? (
                    <p className="py-6 text-center font-mono text-xs text-muted-foreground">Belum ada snippet Anda yang di-fork pengguna lain.</p>
                ) : (
                    <ul className="space-y-2">
                        {data.topForkedSnippets.map((item) => (
                            <li key={item.id}>
                                <Link
                                    href={item.slug ? `/s/${item.slug}` : `/snippets/${item.id}/edit`}
                                    className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface/60 px-3 py-2 text-xs transition-colors hover:border-foreground/30"
                                >
                                    <div className="min-w-0">
                                        <p className="truncate font-medium text-foreground">{item.title}</p>
                                        <p className="font-mono text-[11px] text-muted-foreground">{getLanguageLabel(item.language)}</p>
                                    </div>
                                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-primary">
                                        <GitFork className="h-3.5 w-3.5" />
                                        {item.forkCount}
                                        <ExternalLink className="ml-1 h-3 w-3 text-muted-foreground" />
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
