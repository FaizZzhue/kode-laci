import { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, handleDatabaseError, okResponse } from "@/lib/api-response";
import { getTagsBySnippetIds } from "@/lib/snippet-tags";
import { supabase } from "@/lib/supabase";
import { uuidSchema } from "@/lib/validations";
import { authGuard } from "@/middleware/auth-guard";
import type { RouteIdParams, Snippet } from "@/types";

const updateCollectionSchema = z.object({
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().max(240).optional().default(""),
});

export async function GET(request: NextRequest, { params }: RouteIdParams) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) return errorResponse("ID koleksi tidak valid.", 400);

    const { data: col } = await supabase
        .from("collections")
        .select("id")
        .eq("id", id)
        .eq("user_id", payload.id)
        .maybeSingle();

    if (!col) return errorResponse("Koleksi tidak ditemukan.", 404);

    const { data: links, error: linkErr } = await supabase
        .from("collection_snippets")
        .select("snippet_id")
        .eq("collection_id", id)
        .order("added_at", { ascending: false });

    if (linkErr) return handleDatabaseError(linkErr, "Gagal memuat isi koleksi.");

    const snippetIds = (links ?? []).map((l) => l.snippet_id);
    if (snippetIds.length === 0) return okResponse<Snippet[]>([]);

    const { data: rows, error } = await supabase
        .from("snippets")
        .select("id, user_id, title, description, code, language, is_public, slug, forked_from, created_at, updated_at, author:users!snippets_user_id_fkey(username, avatar_url)")
        .in("id", snippetIds);

    if (error) return handleDatabaseError(error, "Gagal memuat snippet koleksi.");

    const tagMap = await getTagsBySnippetIds(snippetIds);
    const snippets: Snippet[] = (rows ?? [])
        .filter((row) => row.is_public || row.user_id === payload.id)
        .map((row) => ({
            ...row,
            author: Array.isArray(row.author) ? (row.author[0] ?? null) : row.author,
            tags: tagMap.get(row.id) ?? [],
        }));

    return okResponse(snippets);
}

export async function PUT(request: NextRequest, { params }: RouteIdParams) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) return errorResponse("ID koleksi tidak valid.", 400);

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return errorResponse("Format JSON tidak valid.", 400);
    }

    const parsed = updateCollectionSchema.safeParse(body);
    if (!parsed.success) return errorResponse("Input koleksi tidak valid.", 400);

    const { data, error } = await supabase
        .from("collections")
        .update({ name: parsed.data.name, description: parsed.data.description })
        .eq("id", id)
        .eq("user_id", payload.id)
        .select("id, name, description, is_public, created_at, updated_at")
        .maybeSingle();

    if (error) return handleDatabaseError(error, "Gagal memperbarui koleksi.");
    if (!data) return errorResponse("Koleksi tidak ditemukan.", 404);
    return okResponse(data);
}

export async function DELETE(request: NextRequest, { params }: RouteIdParams) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) return errorResponse("ID koleksi tidak valid.", 400);

    const { error } = await supabase
        .from("collections")
        .delete()
        .eq("id", id)
        .eq("user_id", payload.id);

    if (error) return handleDatabaseError(error, "Gagal menghapus koleksi.");
    return okResponse({ deleted: true });
}
