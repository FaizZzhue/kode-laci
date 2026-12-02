import { NextRequest } from "next/server";
import { errorResponse, okResponse } from "@/lib/api-response";
import { getPublicProfileByUsername } from "@/lib/public-profile";
import { enforceRateLimit } from "@/lib/rate-limit";
import type { RouteUsernameParams } from "@/types";

export async function GET(request: NextRequest, { params }: RouteUsernameParams) {
    const rateLimited = enforceRateLimit(request, "public-profile", { windowMs: 60_000, limit: 60 });
    if (rateLimited) return rateLimited;

    const { username } = await params;

    try {
        const profile = await getPublicProfileByUsername(username);
        if (!profile) return errorResponse("Profil pengguna tidak ditemukan.", 404);
        return okResponse(profile);
    } catch (err) {
        console.error("Fetch public profile failed:", err);
        return errorResponse("Gagal memuat profil pengguna.", 500);
    }
}
