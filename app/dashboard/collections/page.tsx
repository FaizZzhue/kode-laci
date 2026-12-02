"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, FolderHeart, FolderPlus, Loader2, Plus, Star, Trash2, X } from "lucide-react";
import { SnippetCard } from "@/components/snippets/snippet-card";
import { Button } from "@/components/ui/button";
import { useMySnippets } from "@/hooks/use-snippets";
import {
    addSnippetToCollection, createCollection, deleteCollection,
    fetchCollections, fetchCollectionSnippets, fetchFavorites, removeSnippetFromCollection,
} from "@/lib/post-mvp-api";
import { extractApiError } from "@/lib/snippet-api";
import { cn } from "@/lib/utils";
import type { CollectionItem, Snippet } from "@/types";

export default function CollectionsPage() {
    const [tab, setTab] = useState<"collections" | "favorites">("collections");
    const [collections, setCollections] = useState<CollectionItem[]>([]);
    const [activeColId, setActiveColId] = useState<string | null>(null);
    const [colSnippets, setColSnippets] = useState<Snippet[]>([]);
    const [favorites, setFavorites] = useState<Snippet[]>([]);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [selectedSnippetToAdd, setSelectedSnippetToAdd] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const { snippets: mySnippets } = useMySnippets({ limit: 50 });

    useEffect(() => {
        let active = true;
        Promise.all([fetchCollections(), fetchFavorites()])
            .then(([cols, favData]) => {
                if (!active) return;
                setCollections(cols);
                setFavorites(favData.snippets);
                setActiveColId((prev) => (prev && cols.some((c) => c.id === prev) ? prev : cols[0]?.id ?? null));
            })
            .catch((err) => {
                if (active) setError(extractApiError(err, "Gagal memuat koleksi. Pastikan migrasi SQL terbaru sudah dijalankan di Supabase."));
            })
            .finally(() => { if (active) setIsLoading(false); });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        if (!activeColId) return;
        let active = true;
        fetchCollectionSnippets(activeColId)
            .then((items) => { if (active) setColSnippets(items); })
            .catch(() => { if (active) setColSnippets([]); });
        return () => { active = false; };
    }, [activeColId]);

    async function handleCreate(e: React.FormEvent) {
        e.preventDefault();
        if (!name.trim()) return;
        setBusy(true);
        setError(null);
        try {
            const created = await createCollection({ name: name.trim(), description: description.trim() });
            setName("");
            setDescription("");
            setCollections((prev) => [created, ...prev]);
            setActiveColId(created.id);
        } catch (err) {
            setError(extractApiError(err, "Gagal membuat koleksi."));
        } finally {
            setBusy(false);
        }
    }

    async function handleDeleteCollection(id: string) {
        setBusy(true);
        try {
            await deleteCollection(id);
            const next = collections.filter((c) => c.id !== id);
            setCollections(next);
            if (activeColId === id) setActiveColId(next[0]?.id ?? null);
        } catch (err) {
            setError(extractApiError(err, "Gagal menghapus koleksi."));
        } finally {
            setBusy(false);
        }
    }

    async function handleAddSnippet() {
        if (!activeColId || !selectedSnippetToAdd) return;
        setBusy(true);
        try {
            await addSnippetToCollection(activeColId, selectedSnippetToAdd);
            setSelectedSnippetToAdd("");
            const updated = await fetchCollectionSnippets(activeColId);
            setColSnippets(updated);
            setCollections((prev) => prev.map((c) => (c.id === activeColId ? { ...c, snippet_count: updated.length } : c)));
        } catch (err) {
            setError(extractApiError(err, "Gagal menambahkan snippet ke koleksi."));
        } finally {
            setBusy(false);
        }
    }

    async function handleRemoveFromCol(snippetId: string) {
        if (!activeColId) return;
        await removeSnippetFromCollection(activeColId, snippetId);
        setColSnippets((prev) => prev.filter((s) => s.id !== snippetId));
        setCollections((prev) => prev.map((c) => (c.id === activeColId ? { ...c, snippet_count: Math.max(0, c.snippet_count - 1) } : c)));
    }

    const activeCollection = collections.find((c) => c.id === activeColId) ?? null;

    return (
        <main className="flex-1 bg-background">
            <section className="mx-auto max-w-container-max space-y-6 px-gutter py-8 lg:py-10">
                <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
                    <div className="space-y-1.5">
                        <Link href="/dashboard" className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground">
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>kembali ke laci saya</span>
                        </Link>
                        <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                            Koleksi &amp; Favorit
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Kelompokkan snippet ke dalam folder koleksi dan akses potongan kode yang Anda bintangi.
                        </p>
                    </div>

                    <div className="inline-flex rounded-md border border-border bg-surface p-0.5 font-mono text-xs">
                        <button type="button" onClick={() => setTab("collections")} className={cn("inline-flex items-center gap-1.5 rounded px-3 py-1.5", tab === "collections" ? "bg-foreground text-background" : "text-muted-foreground")}>
                            <FolderHeart className="h-3.5 w-3.5" />
                            <span>Koleksi ({collections.length})</span>
                        </button>
                        <button type="button" onClick={() => setTab("favorites")} className={cn("inline-flex items-center gap-1.5 rounded px-3 py-1.5", tab === "favorites" ? "bg-foreground text-background" : "text-muted-foreground")}>
                            <Star className="h-3.5 w-3.5" />
                            <span>Favorit ({favorites.length})</span>
                        </button>
                    </div>
                </div>

                {error && <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>}

                {isLoading ? (
                    <div className="flex min-h-48 items-center justify-center font-mono text-xs text-muted-foreground">
                        <Loader2 className="mr-2 h-4 w-4 animate-spin text-primary" />memuat koleksi...
                    </div>
                ) : tab === "favorites" ? (
                    favorites.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                            Belum ada snippet favorit. Klik tombol <strong>Favorit</strong> pada halaman snippet publik mana saja.
                        </div>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {favorites.map((snippet, idx) => <SnippetCard key={snippet.id} snippet={snippet} mode="public" index={idx} />)}
                        </div>
                    )
                ) : (
                    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
                        <div className="space-y-4">
                            <form onSubmit={handleCreate} className="space-y-2.5 rounded-lg border border-border bg-card p-4">
                                <p className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-foreground">
                                    <FolderPlus className="h-4 w-4 text-primary" />Koleksi Baru
                                </p>
                                <input type="text" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama koleksi (mis. React Hooks)" className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs focus:border-primary focus:outline-none" />
                                <input type="text" maxLength={240} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Deskripsi singkat (opsional)" className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs focus:border-primary focus:outline-none" />
                                <Button type="submit" size="sm" className="w-full" disabled={busy}>Buat Koleksi</Button>
                            </form>

                            <div className="space-y-1.5">
                                {collections.map((col) => (
                                    <div key={col.id} className={cn("flex items-center justify-between rounded-md border px-3 py-2 text-xs transition-colors", activeColId === col.id ? "border-primary bg-primary/10 text-foreground" : "border-border bg-card text-muted-foreground hover:text-foreground")}>
                                        <button type="button" onClick={() => setActiveColId(col.id)} className="min-w-0 flex-1 text-left">
                                            <p className="truncate font-medium text-foreground">{col.name}</p>
                                            <p className="font-mono text-[10px] text-muted-foreground">{col.snippet_count} snippet</p>
                                        </button>
                                        <button type="button" onClick={() => handleDeleteCollection(col.id)} aria-label={`Hapus koleksi ${col.name}`} className="rounded p-1 text-muted-foreground hover:text-destructive">
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-4">
                            {activeCollection ? (
                                <>
                                    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <h2 className="font-display text-lg font-bold text-foreground">{activeCollection.name}</h2>
                                            {activeCollection.description && <p className="text-xs text-muted-foreground">{activeCollection.description}</p>}
                                        </div>
                                        <div className="flex gap-2">
                                            <select value={selectedSnippetToAdd} onChange={(e) => setSelectedSnippetToAdd(e.target.value)} aria-label="Pilih snippet untuk ditambahkan" className="h-8 rounded-md border border-input bg-background px-2.5 font-mono text-xs">
                                                <option value="">Tambah snippet...</option>
                                                {mySnippets.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                                            </select>
                                            <Button type="button" size="xs" onClick={handleAddSnippet} disabled={!selectedSnippetToAdd || busy}>
                                                <Plus className="h-3.5 w-3.5" />Tambah
                                            </Button>
                                        </div>
                                    </div>

                                    {colSnippets.length === 0 ? (
                                        <div className="rounded-lg border border-dashed border-border p-10 text-center text-xs text-muted-foreground">
                                            Koleksi ini masih kosong. Pilih snippet di atas untuk menambahkannya.
                                        </div>
                                    ) : (
                                        <div className="grid gap-4 md:grid-cols-2">
                                            {colSnippets.map((snippet, idx) => (
                                                <div key={snippet.id} className="relative">
                                                    <SnippetCard snippet={snippet} mode="public" index={idx} />
                                                    <button type="button" onClick={() => handleRemoveFromCol(snippet.id)} title="Keluarkan dari koleksi" className="absolute top-3 right-3 z-20 rounded border border-border bg-background/90 p-1 text-muted-foreground hover:text-destructive">
                                                        <X className="h-3 w-3" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </>
                            ) : (
                                <div className="rounded-lg border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
                                    Buat koleksi pertama Anda di sebelah kiri untuk mulai mengelompokkan snippet.
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </section>
        </main>
    );
}
