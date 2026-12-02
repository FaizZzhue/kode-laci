"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GistImportPanel } from "@/components/snippets/gist-import-panel";
import { SnippetForm } from "@/components/snippets/snippet-form";
import { createSnippet, extractApiError } from "@/lib/snippet-api";
import type { SnippetPayload } from "@/types";

export default function NewSnippetPage() {
    const router = useRouter();
    const [importedValues, setImportedValues] = useState<Partial<SnippetPayload> | undefined>(undefined);
    const [importRevision, setImportRevision] = useState(0);

    async function handleCreate(values: SnippetPayload) {
        try {
            await createSnippet(values);
            router.push("/dashboard");
        } catch (err) {
            throw new Error(extractApiError(err, "Gagal membuat snippet."));
        }
    }

    function handleApplyGist(values: Partial<SnippetPayload>) {
        setImportedValues(values);
        setImportRevision((prev) => prev + 1);
    }

    return (
        <main className="flex flex-1 flex-col">
            <GistImportPanel
                onApplyFile={handleApplyGist}
                onBulkImported={() => router.push("/dashboard")}
            />
            <SnippetForm
                key={importRevision}
                initialValues={importedValues}
                heading="Simpan Snippet Baru"
                subheading="Atur sebagai draft private atau publikasikan untuk mendapat URL unik /s/slug."
                submitLabel="Simpan ke Laci"
                onSubmit={handleCreate}
                onCancel={() => router.push("/dashboard")}
            />
        </main>
    );
}
