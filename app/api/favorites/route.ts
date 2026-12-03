import { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, handleDatabaseError, okResponse } from "@/lib/api-response";
import { getTagsBySnippetIds } from "@/lib/snippet-tags";
import { supabase } from "@/lib/supabase";
import { uuidSchema } from "@/lib/validations";
import { authGuard } from "@/middleware/auth-guard";
import type { Snippet } from "@/types";

const favoriteSchema = z.object({ snippetId: uuidSchema });

export async function GET(request: NextRequest) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { data: favs, error } = await supabase
        .from("snippet_favorites")
        .select("snippet_id")
        .eq("user_id", payload.id)
        .order("created_at", { ascending: false });

    if (error) return handleDatabaseError(error, "Gagal memuat favorit.");

    const ids = (favs ?? []).map((f) => f.snippet_id);
    if (ids.length === 0) return okResponse({ ids: [], snippets: [] as Snippet[] });

    const { data: rows, error: snErr } = await supabase
        .from("snippets")
        .select("id, user_id, title, description, code, language, is_public, slug, forked_from, created_at, updated_at, author:users!snippets_user_id_fkey(username, avatar_url)")
        .in("id", ids);

    if (snErr) return handleDatabaseError(snErr, "Gagal memuat daftar snippet favorit.");

    const tagMap = await getTagsBySnippetIds(ids);
    const snippets: Snippet[] = (rows ?? [])
        .filter((row) => row.is_public || row.user_id === payload.id)
        .map((row) => ({
            ...row,
            author: Array.isArray(row.author) ? (row.author[0] ?? null) : row.author,
            tags: tagMap.get(row.id) ?? [],
        }));

    return okResponse({ ids, snippets });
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

    const parsed = favoriteSchema.safeParse(body);
    if (!parsed.success) return errorResponse("ID snippet tidak valid.", 400);

    const { data: snippet } = await supabase
        .from("snippets")
        .select("id, user_id, is_public")
        .eq("id", parsed.data.snippetId)
        .maybeSingle();

    if (!snippet || (!snippet.is_public && snippet.user_id !== payload.id)) {
        return errorResponse("Snippet tidak dapat diakses.", 404);
    }

    const { error } = await supabase
        .from("snippet_favorites")
        .upsert({ user_id: payload.id, snippet_id: snippet.id }, { onConflict: "user_id,snippet_id" });

    if (error) return handleDatabaseError(error, "Gagal menyimpan favorit.");
    return okResponse({ favorited: true }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const snippetId = request.nextUrl.searchParams.get("snippetId") ?? "";
    if (!uuidSchema.safeParse(snippetId).success) return errorResponse("ID snippet tidak valid.", 400);

    const { error } = await supabase
        .from("snippet_favorites")
        .delete()
        .eq("user_id", payload.id)
        .eq("snippet_id", snippetId);

    if (error) return handleDatabaseError(error, "Gagal menghapus favorit.");
    return okResponse({ favorited: false });
}
