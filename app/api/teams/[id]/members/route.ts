import { NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, handleDatabaseError, okResponse } from "@/lib/api-response";
import { supabase } from "@/lib/supabase";
import { uuidSchema } from "@/lib/validations";
import { authGuard } from "@/middleware/auth-guard";
import type { RouteIdParams } from "@/types";

const inviteSchema = z.object({
    identifier: z.string().trim().min(3, "Masukkan username atau email anggota.").max(255),
    role: z.enum(["editor", "viewer"]).default("editor"),
});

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
        return errorResponse("Hanya owner atau editor yang dapat mengundang anggota.", 403);
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return errorResponse("Format JSON tidak valid.", 400);
    }

    const parsed = inviteSchema.safeParse(body);
    if (!parsed.success) return errorResponse(parsed.error.issues[0]?.message ?? "Input tidak valid.", 400);

    const ident = parsed.data.identifier.replace(/^@/, "").toLowerCase();
    const isEmail = ident.includes("@");

    const { data: targetUser } = await supabase
        .from("users")
        .select("id, username")
        .ilike(isEmail ? "email" : "username", ident)
        .maybeSingle();

    if (!targetUser) return errorResponse("Pengguna dengan username/email tersebut tidak ditemukan.", 404);

    const { error } = await supabase
        .from("team_members")
        .upsert({ team_id: id, user_id: targetUser.id, role: parsed.data.role }, { onConflict: "team_id,user_id" });

    if (error) return handleDatabaseError(error, "Gagal menambahkan anggota tim.");
    return okResponse({ invited: true, username: targetUser.username }, { status: 201 });
}

export async function DELETE(request: NextRequest, { params }: RouteIdParams) {
    const payload = authGuard(request);
    if (!payload) return errorResponse("Unauthorized", 401);

    const { id } = await params;
    const targetUserId = request.nextUrl.searchParams.get("userId") ?? "";
    if (!uuidSchema.safeParse(id).success || !uuidSchema.safeParse(targetUserId).success) {
        return errorResponse("Parameter ID tidak valid.", 400);
    }

    const { data: team } = await supabase.from("teams").select("owner_id").eq("id", id).maybeSingle();
    if (!team) return errorResponse("Tim tidak ditemukan.", 404);
    if (team.owner_id === targetUserId) return errorResponse("Pemilik tim tidak dapat dikeluarkan.", 400);
    if (team.owner_id !== payload.id && targetUserId !== payload.id) {
        return errorResponse("Hanya pemilik tim yang dapat mengeluarkan anggota lain.", 403);
    }

    const { error } = await supabase
        .from("team_members")
        .delete()
        .eq("team_id", id)
        .eq("user_id", targetUserId);

    if (error) return handleDatabaseError(error, "Gagal mengeluarkan anggota.");
    return okResponse({ removed: true });
}
