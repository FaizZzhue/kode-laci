import { NextRequest } from "next/server";
import { errorResponse, handleDatabaseError, okResponse } from "@/lib/api-response";
import { getTagsBySnippetIds } from "@/lib/snippet-tags";
import { supabase } from "@/lib/supabase";
import { uuidSchema } from "@/lib/validations";
import { authGuard } from "@/middleware/auth-guard";
import type { RouteIdParams, Snippet, TeamDetail, TeamMember, TeamRole } from "@/types";

export async function GET(request: NextRequest, { params }: RouteIdParams) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) return errorResponse("ID tim tidak valid.", 400);

    const { data: membership } = await supabase
        .from("team_members")
        .select("role")
        .eq("team_id", id)
        .eq("user_id", payload.id)
        .maybeSingle();

    if (!membership) return errorResponse("Anda tidak memiliki akses ke tim ini.", 403);

    const [{ data: team, error: teamErr }, { data: memberRows }, { data: linkRows }] = await Promise.all([
        supabase.from("teams").select("id, name, slug, description, owner_id, created_at").eq("id", id).maybeSingle(),
        supabase.from("team_members").select("user_id, role, joined_at, user:users(username, email)").eq("team_id", id).order("joined_at", { ascending: true }),
        supabase.from("team_snippets").select("snippet_id").eq("team_id", id).order("shared_at", { ascending: false }),
    ]);

    if (teamErr) return handleDatabaseError(teamErr, "Gagal memuat tim.");
    if (!team) return errorResponse("Tim tidak ditemukan.", 404);

    const members: TeamMember[] = (memberRows ?? []).map((row) => {
        const u = Array.isArray(row.user) ? row.user[0] : row.user;
        return {
            user_id: row.user_id,
            username: u?.username ?? "unknown",
            email: u?.email ?? "",
            role: row.role as TeamRole,
            joined_at: row.joined_at,
        };
    });

    const snippetIds = (linkRows ?? []).map((r) => r.snippet_id);
    let snippets: Snippet[] = [];

    if (snippetIds.length > 0) {
        const [{ data: snRows }, tagMap] = await Promise.all([
            supabase
                .from("snippets")
                .select("id, user_id, title, description, code, language, is_public, slug, forked_from, created_at, updated_at, author:users!snippets_user_id_fkey(username, avatar_url)")
                .in("id", snippetIds),
            getTagsBySnippetIds(snippetIds),
        ]);

        snippets = (snRows ?? []).map((row) => ({
            ...row,
            author: Array.isArray(row.author) ? (row.author[0] ?? null) : row.author,
            tags: tagMap.get(row.id) ?? [],
        }));
    }

    const detail: TeamDetail = {
        ...team,
        role: membership.role as TeamRole,
        member_count: members.length,
        snippet_count: snippets.length,
        members,
        snippets,
    };

    return okResponse(detail);
}

export async function DELETE(request: NextRequest, { params }: RouteIdParams) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) return errorResponse("ID tim tidak valid.", 400);

    const { error } = await supabase
        .from("teams")
        .delete()
        .eq("id", id)
        .eq("owner_id", payload.id);

    if (error) return handleDatabaseError(error, "Gagal menghapus tim.");
    return okResponse({ deleted: true });
}
