import { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, handleDatabaseError, okResponse } from "@/lib/api-response";
import { saveSnippetVersionSnapshot } from "@/lib/snippet-versions";
import { getTagsBySnippetIds } from "@/lib/snippet-tags";
import { supabase } from "@/lib/supabase";
import { uuidSchema } from "@/lib/validations";
import { authGuard } from "@/middleware/auth-guard";
import type { RouteIdParams, SnippetVersion } from "@/types";

const restoreSchema = z.object({ versionId: uuidSchema });

export async function GET(request: NextRequest, { params }: RouteIdParams) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) return errorResponse("ID snippet tidak valid.", 400);

    const { data: owned } = await supabase
        .from("snippets")
        .select("id")
        .eq("id", id)
        .eq("user_id", payload.id)
        .maybeSingle();

    if (!owned) return errorResponse("Snippet tidak ditemukan.", 404);

    const { data, error } = await supabase
        .from("snippet_versions")
        .select("id, snippet_id, version_number, title, description, code, language, created_at")
        .eq("snippet_id", id)
        .order("version_number", { ascending: false })
        .limit(30);

    if (error) return handleDatabaseError(error, "Gagal memuat riwayat versi.");
    return okResponse<SnippetVersion[]>(data ?? []);
}

export async function POST(request: NextRequest, { params }: RouteIdParams) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) return errorResponse("ID snippet tidak valid.", 400);

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return errorResponse("Format JSON tidak valid.", 400);
    }

    const parsed = restoreSchema.safeParse(body);
    if (!parsed.success) return errorResponse("ID versi tidak valid.", 400);

    const { data: existing } = await supabase
        .from("snippets")
        .select("id, title, description, code, language")
        .eq("id", id)
        .eq("user_id", payload.id)
        .maybeSingle();

    if (!existing) return errorResponse("Snippet tidak ditemukan.", 404);

    const { data: version } = await supabase
        .from("snippet_versions")
        .select("id, title, description, code, language")
        .eq("id", parsed.data.versionId)
        .eq("snippet_id", id)
        .maybeSingle();

    if (!version) return errorResponse("Versi snippet tidak ditemukan.", 404);

    await saveSnippetVersionSnapshot(existing, payload.id);

    const { data: updated, error } = await supabase
        .from("snippets")
        .update({
            title: version.title,
            description: version.description,
            code: version.code,
            language: version.language,
        })
        .eq("id", id)
        .eq("user_id", payload.id)
        .select("id, user_id, forked_from, title, description, code, language, is_public, slug, created_at, updated_at")
        .single();

    if (error || !updated) return handleDatabaseError(error, "Gagal memulihkan versi snippet.");

    const tagMap = await getTagsBySnippetIds([updated.id]);
    return okResponse({ snippet: { ...updated, tags: tagMap.get(updated.id) ?? [] } }, { message: "Versi berhasil dipulihkan." });
}
