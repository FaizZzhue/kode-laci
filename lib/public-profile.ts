import { supabase } from "@/lib/supabase";
import { getTagsBySnippetIds } from "@/lib/snippet-tags";
import type { LanguageStat, PublicProfileData, Snippet } from "@/types";

const USERNAME_PATTERN = /^[a-zA-Z0-9_-]{3,30}$/;

export async function getPublicProfileByUsername(username: string): Promise<PublicProfileData | null> {
    const trimmed = username.trim();
    if (!USERNAME_PATTERN.test(trimmed)) return null;

    const { data: user, error: userError } = await supabase
        .from("users")
        .select("id, username, avatar_url, created_at")
        .ilike("username", trimmed)
        .maybeSingle();

    if (userError) throw new Error(userError.message);
    if (!user) return null;

    const { data: rows, error: snippetsError } = await supabase
        .from("snippets")
        .select("id, title, description, code, language, is_public, slug, forked_from, created_at, updated_at")
        .eq("user_id", user.id)
        .eq("is_public", true)
        .order("created_at", { ascending: false })
        .limit(100);

    if (snippetsError) throw new Error(snippetsError.message);

    const snippetRows = rows ?? [];
    const snippetIds = snippetRows.map((row) => row.id);

    const [tagMap, forkResult] = await Promise.all([
        getTagsBySnippetIds(snippetIds),
        snippetIds.length > 0
            ? supabase.from("snippets").select("id", { count: "exact", head: true }).in("forked_from", snippetIds)
            : Promise.resolve({ count: 0 }),
    ]);

    const langCounts = new Map<string, number>();
    const snippets: Snippet[] = snippetRows.map((row) => {
        langCounts.set(row.language, (langCounts.get(row.language) ?? 0) + 1);
        return {
            ...row,
            author: { username: user.username, avatar_url: user.avatar_url },
            tags: tagMap.get(row.id) ?? [],
        };
    });

    const topLanguages: LanguageStat[] = Array.from(langCounts.entries())
        .map(([language, count]) => ({ language, count }))
        .sort((a, b) => b.count - a.count);

    return {
        user: {
            username: user.username,
            avatar_url: user.avatar_url,
            created_at: user.created_at,
        },
        stats: {
            publicCount: snippets.length,
            totalForksReceived: forkResult.count ?? 0,
            languageCount: topLanguages.length,
            topLanguages,
        },
        snippets,
    };
}
