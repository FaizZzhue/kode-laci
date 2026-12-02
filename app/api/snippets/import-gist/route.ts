import { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, okResponse } from "@/lib/api-response";
import { fetchGitHubGistPreview } from "@/lib/github-gist";
import { enforceRateLimit } from "@/lib/rate-limit";
import { authGuard } from "@/middleware/auth-guard";

const importGistSchema = z.object({
    url: z.string().trim().min(10, "Masukkan URL atau ID GitHub Gist.").max(300),
});

export async function POST(request: NextRequest) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const rateLimited = enforceRateLimit(request, "import-gist", { windowMs: 60_000, limit: 20 });
    if (rateLimited) return rateLimited;

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return errorResponse("Format JSON tidak valid.", 400);
    }

    const parsed = importGistSchema.safeParse(body);
    if (!parsed.success) {
        return errorResponse(parsed.error.issues[0]?.message ?? "Input tidak valid.", 400);
    }

    try {
        const preview = await fetchGitHubGistPreview(parsed.data.url);
        return okResponse(preview, { message: "GitHub Gist berhasil dibaca." });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Gagal mengimpor GitHub Gist.";
        const status = message.includes("tidak valid") ? 400 : message.includes("tidak ditemukan") ? 404 : 502;
        return errorResponse(message, status);
    }
}
