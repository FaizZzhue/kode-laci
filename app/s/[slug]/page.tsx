import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CodeBlock } from "@/components/snippets/code-block";
import { PublicSnippetHero } from "@/components/snippets/public-snippet-hero";
import { getPublicSnippetBySlug } from "@/lib/public-snippets";
import { getLanguageLabel } from "@/lib/utils";
import type { RouteSlugParams } from "@/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: RouteSlugParams): Promise<Metadata> {
    const { slug } = await params;

    try {
        const snippet = await getPublicSnippetBySlug(slug);
        if (!snippet) return { title: "Snippet Tidak Ditemukan" };
        return { title: snippet.title, description: snippet.description };
    } catch {
        return { title: "Public Snippet" };
    }
}

export default async function PublicSnippetPage({ params }: RouteSlugParams) {
    const { slug } = await params;

    let snippet = null;
    try {
        snippet = await getPublicSnippetBySlug(slug);
    } catch {
        notFound();
    }

    if (!snippet) notFound();

    const formattedDate = new Intl.DateTimeFormat("id-ID", {
        day: "numeric", month: "long", year: "numeric",
    }).format(new Date(snippet.created_at));

    const langLabel = getLanguageLabel(snippet.language);
    const lineCount = snippet.code.split(/\r?\n/).length;

    return (
        <main className="flex-1">
            <PublicSnippetHero snippet={snippet} langLabel={langLabel} formattedDate={formattedDate} lineCount={lineCount} />

            <section className="mx-auto w-full max-w-container-max px-gutter py-8 lg:py-10">
                <CodeBlock code={snippet.code} language={snippet.language} title={snippet.title} isPublic={snippet.is_public} />
            </section>
        </main>
    );
}
