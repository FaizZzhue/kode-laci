import { NextRequest } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { errorResponse, handleDatabaseError, okResponse } from "@/lib/api-response";
import { supabase } from "@/lib/supabase";
import { slugify } from "@/lib/utils";
import { authGuard } from "@/middleware/auth-guard";
import type { TeamRole, TeamSummary } from "@/types";

const createTeamSchema = z.object({
    name: z.string().trim().min(2, "Nama tim minimal 2 karakter.").max(60),
    description: z.string().trim().max(240).optional().default(""),
});

export async function GET(request: NextRequest) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { data: memberships, error: memErr } = await supabase
        .from("team_members")
        .select("team_id, role")
        .eq("user_id", payload.id);

    if (memErr) return handleDatabaseError(memErr, "Gagal memuat daftar tim.");

    const teamIds = (memberships ?? []).map((m) => m.team_id);
    if (teamIds.length === 0) return okResponse<TeamSummary[]>([]);

    const roleByTeam = new Map<string, TeamRole>();
    for (const m of memberships ?? []) roleByTeam.set(m.team_id, m.role as TeamRole);

    const [{ data: teams, error: teamErr }, { data: allMembers }, { data: allSnippets }] = await Promise.all([
        supabase
            .from("teams")
            .select("id, name, slug, description, owner_id, created_at")
            .in("id", teamIds)
            .order("created_at", { ascending: false }),
        supabase.from("team_members").select("team_id").in("team_id", teamIds),
        supabase.from("team_snippets").select("team_id").in("team_id", teamIds),
    ]);

    if (teamErr) return handleDatabaseError(teamErr, "Gagal memuat detail tim.");

    const memberCounts = new Map<string, number>();
    for (const row of allMembers ?? []) memberCounts.set(row.team_id, (memberCounts.get(row.team_id) ?? 0) + 1);

    const snippetCounts = new Map<string, number>();
    for (const row of allSnippets ?? []) snippetCounts.set(row.team_id, (snippetCounts.get(row.team_id) ?? 0) + 1);

    const result: TeamSummary[] = (teams ?? []).map((t) => ({
        ...t,
        role: roleByTeam.get(t.id) ?? "viewer",
        member_count: memberCounts.get(t.id) ?? 1,
        snippet_count: snippetCounts.get(t.id) ?? 0,
    }));

    return okResponse(result);
}

export async function POST(request: NextRequest) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return errorResponse("Format JSON tidak valid.", 400);
    }

    const parsed = createTeamSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.issues[0]?.message ?? "Input tim tidak valid.", 400);

    const slug = `${slugify(parsed.data.name) || "team"}-${nanoid(6).toLowerCase()}`;

    const { data: team, error } = await supabase
        .from("teams")
        .insert({
            name: parsed.data.name,
            slug,
            description: parsed.data.description,
            owner_id: payload.id,
        })
        .select("id, name, slug, description, owner_id, created_at")
        .single();

    if (error || !team) return handleDatabaseError(error, "Gagal membuat tim.");

    const { error: memErr } = await supabase
        .from("team_members")
        .insert({ team_id: team.id, user_id: payload.id, role: "owner" });

    if (memErr) return handleDatabaseError(memErr, "Tim dibuat namun gagal menambahkan pemilik.");

    return okResponse<TeamSummary>(
        { ...team, role: "owner", member_count: 1, snippet_count: 0 },
        { status: 201 }
    );
}
