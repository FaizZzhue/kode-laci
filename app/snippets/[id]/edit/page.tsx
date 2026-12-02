"use client";

import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import Sidebar from "@/components/layout/sidebar";
import { SnippetForm } from "@/components/snippets/snippet-form";
import { SnippetVersionHistory } from "@/components/snippets/snippet-version-history";
import { useMySnippetDetail } from "@/hooks/use-snippets";
import { extractApiError, updateSnippet } from "@/lib/snippet-api";
import type { RouteIdParams, SnippetPayload } from "@/types";

export default function EditSnippetPage({ params }: RouteIdParams) {
    const { id } = use(params);
    const router = useRouter();
    const { snippet, setSnippet, isLoading, error: loadError } = useMySnippetDetail(id);

    async function handleUpdate(values: SnippetPayload) {
        try {
            const updated = await updateSnippet(id, values);
            setSnippet(updated);
            router.push("/dashboard");
        } catch (err) {
            throw new Error(extractApiError(err, "Gagal memperbarui snippet."));
        }
    }

    if (isLoading) {
        return (
            <div className="mx-auto flex w-full max-w-container-max flex-col gap-6 px-gutter py-8 lg:flex-row lg:py-10">
                <Sidebar />
                <main className="flex min-h-64 flex-1 items-center justify-center rounded-lg border border-border bg-card/50">
                    <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin text-primary" />
                        <span>memuat isi snippet...</span>
                    </div>
                </main>
            </div>
        );
    }

    if (loadError || !snippet) {
        return (
            <div className="mx-auto flex w-full max-w-container-max flex-col gap-6 px-gutter py-8 lg:flex-row lg:py-10">
                <Sidebar />
                <main className="min-w-0 flex-1 space-y-4">
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        kembali ke laci
                    </Link>
                    <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">
                        {loadError ?? "Snippet tidak ditemukan."}
                    </div>
                </main>
            </div>
        );
    }

    return (
        <main className="flex flex-1 flex-col">
            <SnippetForm
                key={snippet.updated_at ?? snippet.id}
                heading="Edit Snippet"
                subheading="Perbarui judul, bahasa, tag, atau isi kode snippet Anda."
                publicSlug={snippet.is_public ? snippet.slug : null}
                initialValues={{
                    title: snippet.title,
                    description: snippet.description,
                    language: snippet.language,
                    code: snippet.code ?? "",
                    is_public: snippet.is_public,
                    tags: snippet.tags?.map((t) => t.name) ?? [],
                }}
                submitLabel="Simpan Perubahan"
                onSubmit={handleUpdate}
                onCancel={() => router.push("/dashboard")}
            />
            <SnippetVersionHistory
                snippetId={snippet.id}
                currentCode={snippet.code ?? ""}
                onRestored={(restored) => setSnippet(restored)}
            />
        </main>
    );
}
