"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, Plus, Users } from "lucide-react";
import { TeamWorkspacePanel } from "@/components/dashboard/team-workspace-panel";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useMySnippets } from "@/hooks/use-snippets";
import { createTeam, deleteTeam, fetchTeamDetail, fetchTeams } from "@/lib/post-mvp-api";
import { extractApiError } from "@/lib/snippet-api";
import { cn } from "@/lib/utils";
import type { TeamDetail, TeamSummary } from "@/types";

export default function TeamsPage() {
    const { user } = useAuth();
    const { snippets: mySnippets } = useMySnippets({ limit: 50 });

    const [teams, setTeams] = useState<TeamSummary[]>([]);
    const [activeTeamId, setActiveTeamId] = useState<string | null>(null);
    const [activeDetail, setActiveDetail] = useState<TeamDetail | null>(null);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const refreshTeamsAndDetail = useCallback(async (teamId: string | null) => {
        try {
            const list = await fetchTeams();
            setTeams(list);
            const targetId = teamId && list.some((t) => t.id === teamId) ? teamId : list[0]?.id ?? null;
            setActiveTeamId(targetId);
            if (targetId) {
                const detail = await fetchTeamDetail(targetId);
                setActiveDetail(detail);
            } else {
                setActiveDetail(null);
            }
        } catch (err) {
            setError(extractApiError(err, "Gagal memuat tim."));
        }
    }, []);

    useEffect(() => {
        let active = true;
        fetchTeams()
            .then((list) => {
                if (!active) return;
                setTeams(list);
                setActiveTeamId((prev) => (prev && list.some((t) => t.id === prev) ? prev : list[0]?.id ?? null));
            })
            .catch((err) => {
                if (active) setError(extractApiError(err, "Gagal memuat tim. Pastikan migrasi SQL terbaru sudah dijalankan di Supabase."));
            })
            .finally(() => { if (active) setIsLoading(false); });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        if (!activeTeamId) return;
        let active = true;
        fetchTeamDetail(activeTeamId)
            .then((detail) => { if (active) setActiveDetail(detail); })
            .catch(() => { if (active) setActiveDetail(null); });
        return () => { active = false; };
    }, [activeTeamId]);

    async function handleCreateTeam(e: React.FormEvent) {
        e.preventDefault();
        if (!name.trim()) return;
        setBusy(true);
        setError(null);
        try {
            const created = await createTeam({ name: name.trim(), description: description.trim() });
            setName("");
            setDescription("");
            setTeams((prev) => [created, ...prev]);
            setActiveTeamId(created.id);
        } catch (err) {
            setError(extractApiError(err, "Gagal membuat tim."));
        } finally {
            setBusy(false);
        }
    }

    async function handleDeleteTeam(teamId: string) {
        await deleteTeam(teamId);
        const remaining = teams.filter((t) => t.id !== teamId);
        setTeams(remaining);
        const nextId = remaining[0]?.id ?? null;
        setActiveTeamId(nextId);
        if (!nextId) setActiveDetail(null);
    }

    return (
        <main className="flex-1 bg-background">
            <section className="mx-auto max-w-container-max space-y-6 px-gutter py-8 lg:py-10">
                <div className="space-y-1.5 border-b border-border pb-6">
                    <Link href="/dashboard" className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground">
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>kembali ke laci saya</span>
                    </Link>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                        Team Workspace
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Kelola ruang kerja kolaborasi untuk berbagi snippet internal bersama tim Anda.
                    </p>
                </div>

                {error && <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>}

                {isLoading ? (
                    <div className="flex min-h-48 items-center justify-center font-mono text-xs text-muted-foreground">
                        <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" />memuat workspace tim...
                    </div>
                ) : (
                    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
                        <div className="space-y-4">
                            <form onSubmit={handleCreateTeam} className="space-y-2.5 rounded-lg border border-border bg-card p-4">
                                <p className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-foreground">
                                    <Plus className="h-4 w-4 text-primary" />Buat Tim Baru
                                </p>
                                <input type="text" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama tim (mis. Core Backend)" className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs focus:border-primary focus:outline-none" />
                                <input type="text" maxLength={240} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Deskripsi singkat (opsional)" className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs focus:border-primary focus:outline-none" />
                                <Button type="submit" size="sm" className="w-full" disabled={busy}>Buat Workspace</Button>
                            </form>

                            <div className="space-y-1.5">
                                {teams.map((team) => (
                                    <button
                                        key={team.id}
                                        type="button"
                                        onClick={() => setActiveTeamId(team.id)}
                                        className={cn(
                                            "w-full rounded-md border px-3 py-2.5 text-left text-xs transition-colors",
                                            activeTeamId === team.id ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground"
                                        )}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="truncate font-medium text-foreground">{team.name}</span>
                                            <span className="font-mono text-[10px] uppercase text-primary">{team.role}</span>
                                        </div>
                                        <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                                            {team.member_count} anggota · {team.snippet_count} snippet
                                        </p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            {activeDetail ? (
                                <TeamWorkspacePanel
                                    team={activeDetail}
                                    currentUserId={user?.id}
                                    mySnippets={mySnippets}
                                    onRefresh={() => refreshTeamsAndDetail(activeDetail.id)}
                                    onDeleteTeam={handleDeleteTeam}
                                />
                            ) : (
                                <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
                                    <Users className="h-6 w-6 opacity-50" />
                                    <p>Belum ada tim. Buat workspace tim pertama Anda di panel sebelah kiri.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </section>
        </main>
    );
}
