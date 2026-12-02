import { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, handleDatabaseError, okResponse } from "@/lib/api-response";
import { supabase } from "@/lib/supabase";
import { uuidSchema } from "@/lib/validations";
import { authGuard } from "@/middleware/auth-guard";
import type { RouteIdParams } from "@/types";

const addSchema = z.object({ snippetId: uuidSchema });

export async function POST(request: NextRequest, { params }: RouteIdParams) {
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

    const parsed = addSchema.safeParse(body);
    if (!parsed.success) return errorResponse("ID snippet tidak valid.", 400);

    const { data: col } = await supabase
        .from("collections")
        .select("id")
        .eq("id", id)
        .eq("user_id", payload.id)
        .maybeSingle();

    if (!col) return errorResponse("Koleksi tidak ditemukan.", 404);

    const { data: snippet } = await supabase
        .from("snippets")
        .select("id, user_id, is_public")
        .eq("id", parsed.data.snippetId)
        .maybeSingle();

    if (!snippet || (!snippet.is_public && snippet.user_id !== payload.id)) {
        return errorResponse("Snippet tidak dapat diakses.", 404);
    }

    const { error } = await supabase
        .from("collection_snippets")
        .upsert({ collection_id: id, snippet_id: snippet.id }, { onConflict: "collection_id,snippet_id" });

    if (error) return handleDatabaseError(error, "Gagal menambahkan snippet ke koleksi.");
    return okResponse({ added: true }, { status: 201 });
}

export async function DELETE(request: NextRequest, { params }: RouteIdParams) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    const snippetId = request.nextUrl.searchParams.get("snippetId") ?? "";
    if (!uuidSchema.safeParse(id).success || !uuidSchema.safeParse(snippetId).success) {
        return errorResponse("Parameter ID tidak valid.", 400);
    }

    const { data: col } = await supabase
        .from("collections")
        .select("id")
        .eq("id", id)
        .eq("user_id", payload.id)
        .maybeSingle();

    if (!col) return errorResponse("Koleksi tidak ditemukan.", 404);

    const { error } = await supabase
        .from("collection_snippets")
        .delete()
        .eq("collection_id", id)
        .eq("snippet_id", snippetId);

    if (error) return handleDatabaseError(error, "Gagal menghapus snippet dari koleksi.");
    return okResponse({ removed: true });
}
