import { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, handleDatabaseError, okResponse } from "@/lib/api-response";
import { supabase } from "@/lib/supabase";
import { uuidSchema } from "@/lib/validations";
import { authGuard } from "@/middleware/auth-guard";
import type { RouteIdParams } from "@/types";

const shareSchema = z.object({ snippetId: uuidSchema });

export async function POST(request: NextRequest, { params }: RouteIdParams) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) return errorResponse("ID tim tidak valid.", 400);

    const { data: actor } = await supabase
        .from("team_members")
        .select("role")
        .eq("team_id", id)
        .eq("user_id", payload.id)
        .maybeSingle();

    if (!actor || (actor.role !== "owner" && actor.role !== "editor")) {
        return errorResponse("Hanya owner atau editor yang dapat membagikan snippet ke tim.", 403);
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return errorResponse("Format JSON tidak valid.", 400);
    }

    const parsed = shareSchema.safeParse(body);
    if (!parsed.success) return errorResponse("ID snippet tidak valid.", 400);

    const { data: snippet } = await supabase
        .from("snippets")
        .select("id")
        .eq("id", parsed.data.snippetId)
        .eq("user_id", payload.id)
        .maybeSingle();

    if (!snippet) return errorResponse("Hanya snippet milik Anda yang dapat dibagikan ke tim.", 404);

    const { error } = await supabase
        .from("team_snippets")
        .upsert({ team_id: id, snippet_id: snippet.id, shared_by: payload.id }, { onConflict: "team_id,snippet_id" });

    if (error) return handleDatabaseError(error, "Gagal membagikan snippet ke tim.");
    return okResponse({ shared: true }, { status: 201 });
}

export async function DELETE(request: NextRequest, { params }: RouteIdParams) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    const snippetId = request.nextUrl.searchParams.get("snippetId") ?? "";
    if (!uuidSchema.safeParse(id).success || !uuidSchema.safeParse(snippetId).success) {
        return errorResponse("Parameter ID tidak valid.", 400);
    }

    const { data: actor } = await supabase
        .from("team_members")
        .select("role")
        .eq("team_id", id)
        .eq("user_id", payload.id)
        .maybeSingle();

    if (!actor || (actor.role !== "owner" && actor.role !== "editor")) {
        return errorResponse("Anda tidak memiliki izin menghapus snippet tim.", 403);
    }

    const { error } = await supabase
        .from("team_snippets")
        .delete()
        .eq("team_id", id)
        .eq("snippet_id", snippetId);

    if (error) return handleDatabaseError(error, "Gagal menghapus snippet dari tim.");
    return okResponse({ removed: true });
}
