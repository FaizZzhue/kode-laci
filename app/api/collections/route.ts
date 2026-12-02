import { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, handleDatabaseError, okResponse } from "@/lib/api-response";
import { supabase } from "@/lib/supabase";
import { authGuard } from "@/middleware/auth-guard";
import type { CollectionItem } from "@/types";

const createCollectionSchema = z.object({
    name: z.string().trim().min(2, "Nama koleksi minimal 2 karakter.").max(60),
    description: z.string().trim().max(240).optional().default(""),
    is_public: z.boolean().optional().default(false),
});

export async function GET(request: NextRequest) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { data: rows, error } = await supabase
        .from("collections")
        .select("id, name, description, is_public, created_at, updated_at")
        .eq("user_id", payload.id)
        .order("created_at", { ascending: false });

    if (error) return handleDatabaseError(error, "Gagal memuat koleksi.");

    const collections = rows ?? [];
    const ids = collections.map((c) => c.id);
    const linksMap = new Map<string, string[]>();

    if (ids.length > 0) {
        const { data: links } = await supabase
            .from("collection_snippets")
            .select("collection_id, snippet_id")
            .in("collection_id", ids);

        for (const link of links ?? []) {
            const list = linksMap.get(link.collection_id) ?? [];
            list.push(link.snippet_id);
            linksMap.set(link.collection_id, list);
        }
    }

    const result: CollectionItem[] = collections.map((col) => {
        const snippetIds = linksMap.get(col.id) ?? [];
        return { ...col, snippet_count: snippetIds.length, snippet_ids: snippetIds };
    });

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

    const parsed = createCollectionSchema.safeParse(body);
    if (!parsed.success) {
        return errorResponse(parsed.error.issues[0]?.message ?? "Input koleksi tidak valid.", 400);
    }

    const { data, error } = await supabase
        .from("collections")
        .insert({
            user_id: payload.id,
            name: parsed.data.name,
            description: parsed.data.description,
            is_public: parsed.data.is_public,
        })
        .select("id, name, description, is_public, created_at, updated_at")
        .single();

    if (error) return handleDatabaseError(error, "Gagal membuat koleksi.");

    return okResponse<CollectionItem>({ ...data, snippet_count: 0, snippet_ids: [] }, { status: 201 });
}
