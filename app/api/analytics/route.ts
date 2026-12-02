import { NextRequest } from "next/server";
import { computeDashboardAnalytics } from "@/lib/analytics";
import { errorResponse, okResponse } from "@/lib/api-response";
import { getTagsBySnippetIds } from "@/lib/snippet-tags";
import { supabase } from "@/lib/supabase";
import { authGuard } from "@/middleware/auth-guard";

export async function GET(request: NextRequest) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { data: rows, error } = await supabase
        .from("snippets")
        .select("id, title, slug, language, is_public, forked_from, code, created_at")
        .eq("user_id", payload.id)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Fetch analytics snippets failed:", error);
        return errorResponse("Gagal memuat data analitik.", 500);
    }

    const snippets = rows ?? [];
    const snippetIds = snippets.map((row) => row.id);

    const [tagMap, forkRowsResult] = await Promise.all([
        getTagsBySnippetIds(snippetIds),
        snippetIds.length > 0
            ? supabase.from("snippets").select("forked_from").in("forked_from", snippetIds)
            : Promise.resolve({ data: [] as Array<{ forked_from: string | null }>, error: null }),
    ]);

    const forkCountsById = new Map<string, number>();
    for (const row of forkRowsResult.data ?? []) {
        if (!row.forked_from) continue;
        forkCountsById.set(row.forked_from, (forkCountsById.get(row.forked_from) ?? 0) + 1);
    }

    const analytics = computeDashboardAnalytics(snippets, tagMap, forkCountsById);
    return okResponse(analytics);
}
