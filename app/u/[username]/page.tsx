import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { UserProfileClient } from "@/components/profile/user-profile-client";
import { UserProfileHero } from "@/components/profile/user-profile-hero";
import { getPublicProfileByUsername } from "@/lib/public-profile";
import type { RouteUsernameParams } from "@/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: RouteUsernameParams): Promise<Metadata> {
    const { username } = await params;

    try {
        const profile = await getPublicProfileByUsername(username);
        if (!profile) return { title: "Pengguna Tidak Ditemukan" };
        return {
            title: `@${profile.user.username}`,
            description: `Koleksi ${profile.stats.publicCount} snippet kode publik milik @${profile.user.username} di KodeLaci.`,
        };
    } catch {
        return { title: "Profil Pengguna" };
    }
}

export default async function UserProfilePage({ params }: RouteUsernameParams) {
    const { username } = await params;

    let profile = null;
    try {
        profile = await getPublicProfileByUsername(username);
    } catch {
        notFound();
    }

    if (!profile) notFound();

    return (
        <main className="flex-1 bg-background">
            <UserProfileHero profile={profile} />
            <UserProfileClient
                username={profile.user.username}
                snippets={profile.snippets}
                topLanguages={profile.stats.topLanguages}
            />
        </main>
    );
}
