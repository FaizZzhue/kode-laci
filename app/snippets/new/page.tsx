"use client";

import { useRouter } from "next/navigation";
import { SnippetForm } from "@/components/snippets/snippet-form";
import { createSnippet, extractApiError } from "@/lib/snippet-api";
import type { SnippetPayload } from "@/types";

export default function NewSnippetPage() {
    const router = useRouter();

    async function handleCreate(values: SnippetPayload) {
        try {
            await createSnippet(values);
            router.push("/dashboard");
        } catch (err) {
            throw new Error(extractApiError(err, "Gagal membuat snippet."));
        }
    }

    return (
        <main className="flex flex-1 flex-col">
            <SnippetForm
                heading="Simpan Snippet Baru"
                subheading="Atur sebagai draft private atau publikasikan untuk mendapat URL unik /s/slug."
                submitLabel="Simpan ke Laci"
                onSubmit={handleCreate}
                onCancel={() => router.push("/dashboard")}
            />
        </main>
    );
}
