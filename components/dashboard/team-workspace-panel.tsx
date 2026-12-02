"use client";

import { useState } from "react";
import { Plus, Share2, Trash2, UserPlus, Users, X } from "lucide-react";
import { SnippetCard } from "@/components/snippets/snippet-card";
import { Button } from "@/components/ui/button";
import {
    inviteTeamMember, removeTeamMember, shareSnippetToTeam, unshareSnippetFromTeam,
} from "@/lib/post-mvp-api";
import { extractApiError } from "@/lib/snippet-api";
import type { Snippet, TeamDetail, TeamRole } from "@/types";

interface TeamWorkspacePanelProps {
    team: TeamDetail;
    currentUserId?: string;
    mySnippets: Snippet[];
    onRefresh: () => Promise<void>;
    onDeleteTeam: (teamId: string) => Promise<void>;
}

export function TeamWorkspacePanel({ team, currentUserId, mySnippets, onRefresh, onDeleteTeam }: TeamWorkspacePanelProps) {
    const [identifier, setIdentifier] = useState("");
    const [role, setRole] = useState<Exclude<TeamRole, "owner">>("editor");
    const [snippetId, setSnippetId] = useState("");
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const canEdit = team.role === "owner" || team.role === "editor";
    const isOwner = team.role === "owner";

    async function handleInvite(e: React.FormEvent) {
        e.preventDefault();
        if (!identifier.trim()) return;
        setBusy(true);
        setError(null);
        try {
            await inviteTeamMember(team.id, identifier.trim(), role);
            setIdentifier("");
            await onRefresh();
        } catch (err) {
            setError(extractApiError(err, "Gagal mengundang anggota."));
        } finally {
            setBusy(false);
        }
    }

    async function handleRemoveMember(userId: string) {
        setBusy(true);
        setError(null);
        try {
            await removeTeamMember(team.id, userId);
            await onRefresh();
        } catch (err) {
            setError(extractApiError(err, "Gagal mengeluarkan anggota."));
        } finally {
            setBusy(false);
        }
    }

    async function handleShareSnippet() {
        if (!snippetId) return;
        setBusy(true);
        setError(null);
        try {
            await shareSnippetToTeam(team.id, snippetId);
            setSnippetId("");
            await onRefresh();
        } catch (err) {
            setError(extractApiError(err, "Gagal membagikan snippet ke tim."));
        } finally {
            setBusy(false);
        }
    }

    async function handleUnshare(targetSnippetId: string) {
        setBusy(true);
        try {
            await unshareSnippetFromTeam(team.id, targetSnippetId);
            await onRefresh();
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <h2 className="font-display text-xl font-bold text-foreground">{team.name}</h2>
                        <span className="rounded border border-primary/40 bg-primary/10 px-2 py-0.5 font-mono text-[10px] uppercase text-primary">
                            {team.role}
                        </span>
                    </div>
                    {team.description && <p className="mt-1 text-xs text-muted-foreground">{team.description}</p>}
                </div>
                {isOwner && (
                    <Button type="button" variant="outline" size="xs" onClick={() => onDeleteTeam(team.id)} disabled={busy}>
                        <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        <span>Hapus Tim</span>
                    </Button>
                )}
            </div>

            {error && <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-2.5 text-xs text-destructive">{error}</div>}

            <div className="rounded-lg border border-border bg-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="inline-flex items-center gap-2 font-display text-sm font-semibold text-foreground">
                        <Users className="h-4 w-4 text-primary" />Anggota Tim ({team.members.length})
                    </h3>
                    {canEdit && (
                        <form onSubmit={handleInvite} className="flex flex-wrap gap-2">
                            <input
                                type="text" value={identifier} onChange={(e) => setIdentifier(e.target.value)}
                                placeholder="username atau email..." aria-label="Username atau email anggota"
                                className="h-8 rounded-md border border-input bg-background px-2.5 font-mono text-xs focus:border-primary focus:outline-none"
                            />
                            <select value={role} onChange={(e) => setRole(e.target.value as Exclude<TeamRole, "owner">)} aria-label="Peran anggota" className="h-8 rounded-md border border-input bg-background px-2 font-mono text-xs">
                                <option value="editor">editor</option>
                                <option value="viewer">viewer</option>
                            </select>
                            <Button type="submit" size="xs" disabled={busy || !identifier.trim()}>
                                <UserPlus className="h-3.5 w-3.5" />Undang
                            </Button>
                        </form>
                    )}
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                    {team.members.map((member) => (
                        <div key={member.user_id} className="flex items-center justify-between rounded-md border border-border bg-surface/60 px-3 py-2 text-xs">
                            <div className="min-w-0">
                                <p className="truncate font-mono font-medium text-foreground">@{member.username}</p>
                                <p className="truncate text-[11px] text-muted-foreground">{member.email}</p>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{member.role}</span>
                                {member.role !== "owner" && (isOwner || member.user_id === currentUserId) && (
                                    <button type="button" onClick={() => handleRemoveMember(member.user_id)} title="Keluarkan anggota" className="rounded p-1 text-muted-foreground hover:text-destructive">
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="inline-flex items-center gap-2 font-display text-sm font-semibold text-foreground">
                        <Share2 className="h-4 w-4 text-primary" />Snippet Workspace ({team.snippets.length})
                    </h3>
                    {canEdit && (
                        <div className="flex gap-2">
                            <select value={snippetId} onChange={(e) => setSnippetId(e.target.value)} aria-label="Pilih snippet untuk dibagikan ke tim" className="h-8 rounded-md border border-input bg-card px-2.5 font-mono text-xs">
                                <option value="">Bagikan snippet ke tim...</option>
                                {mySnippets.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                            </select>
                            <Button type="button" size="xs" onClick={handleShareSnippet} disabled={!snippetId || busy}>
                                <Plus className="h-3.5 w-3.5" />Bagikan
                            </Button>
                        </div>
                    )}
                </div>

                {team.snippets.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border p-10 text-center text-xs text-muted-foreground">
                        Belum ada snippet di workspace tim ini.
                    </div>
                ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                        {team.snippets.map((snippet, idx) => (
                            <div key={snippet.id} className={expandedId === snippet.id ? "relative md:col-span-2" : "relative"}>
                                <SnippetCard
                                    snippet={snippet}
                                    mode="public"
                                    index={idx}
                                    isExpanded={expandedId === snippet.id}
                                    onToggleExpand={(id) => setExpandedId((curr) => (curr === id ? null : id))}
                                />
                                {canEdit && (
                                    <button type="button" onClick={() => handleUnshare(snippet.id)} title="Hapus dari workspace tim" className="absolute top-3 right-3 z-20 rounded border border-border bg-background/90 p-1 text-muted-foreground hover:text-destructive">
                                        <X className="h-3 w-3" />
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
