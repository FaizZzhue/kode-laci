import { supabase } from "@/lib/supabase";

interface SnapshotTarget {
    id: string;
    title: string;
    description: string;
    code: string;
    language: string;
}

export async function saveSnippetVersionSnapshot(existing: SnapshotTarget, userId: string): Promise<void> {
    try {
        const { data: latest } = await supabase
            .from("snippet_versions")
            .select("version_number")
            .eq("snippet_id", existing.id)
            .order("version_number", { ascending: false })
            .limit(1)
            .maybeSingle();

        const nextVersion = (latest?.version_number ?? 0) + 1;

        await supabase.from("snippet_versions").insert({
            snippet_id: existing.id,
            version_number: nextVersion,
            title: existing.title,
            description: existing.description,
            code: existing.code,
            language: existing.language,
            created_by: userId,
        });
    } catch {
        // Non-blocking so snippet updates still succeed if version table is not yet migrated
    }
}
