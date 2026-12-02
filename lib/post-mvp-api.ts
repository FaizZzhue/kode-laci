import api from "@/lib/api";
import type { ApiResponse, CollectionItem, Snippet, SnippetVersion, TeamDetail, TeamRole, TeamSummary } from "@/types";

export async function fetchCollections(): Promise<CollectionItem[]> {
    const res = await api.get<ApiResponse<CollectionItem[]>>("/collections");
    return res.data.data ?? [];
}

export async function fetchCollectionSnippets(collectionId: string): Promise<Snippet[]> {
    const res = await api.get<ApiResponse<Snippet[]>>(`/collections/${collectionId}`);
    return res.data.data ?? [];
}

export async function createCollection(payload: { name: string; description?: string }): Promise<CollectionItem> {
    const res = await api.post<ApiResponse<CollectionItem>>("/collections", payload);
    if (!res.data.data) throw new Error("Gagal membuat koleksi.");
    return res.data.data;
}

export async function deleteCollection(id: string): Promise<void> {
    await api.delete(`/collections/${id}`);
}

export async function addSnippetToCollection(collectionId: string, snippetId: string): Promise<void> {
    await api.post(`/collections/${collectionId}/snippets`, { snippetId });
}

export async function removeSnippetFromCollection(collectionId: string, snippetId: string): Promise<void> {
    await api.delete(`/collections/${collectionId}/snippets`, { params: { snippetId } });
}

export async function fetchFavorites(): Promise<{ ids: string[]; snippets: Snippet[] }> {
    const res = await api.get<ApiResponse<{ ids: string[]; snippets: Snippet[] }>>("/favorites");
    return res.data.data ?? { ids: [], snippets: [] };
}

export async function toggleFavoriteSnippet(snippetId: string, currentlyFavorited: boolean): Promise<boolean> {
    if (currentlyFavorited) {
        await api.delete("/favorites", { params: { snippetId } });
        return false;
    }
    await api.post("/favorites", { snippetId });
    return true;
}

export async function fetchSnippetVersions(snippetId: string): Promise<SnippetVersion[]> {
    const res = await api.get<ApiResponse<SnippetVersion[]>>(`/snippets/${snippetId}/versions`);
    return res.data.data ?? [];
}

export async function restoreSnippetVersion(snippetId: string, versionId: string): Promise<Snippet> {
    const res = await api.post<ApiResponse<{ snippet: Snippet }>>(`/snippets/${snippetId}/versions`, { versionId });
    if (!res.data.data?.snippet) throw new Error("Gagal memulihkan versi snippet.");
    return res.data.data.snippet;
}

export async function fetchTeams(): Promise<TeamSummary[]> {
    const res = await api.get<ApiResponse<TeamSummary[]>>("/teams");
    return res.data.data ?? [];
}

export async function fetchTeamDetail(teamId: string): Promise<TeamDetail> {
    const res = await api.get<ApiResponse<TeamDetail>>(`/teams/${teamId}`);
    if (!res.data.data) throw new Error("Tim tidak ditemukan.");
    return res.data.data;
}

export async function createTeam(payload: { name: string; description?: string }): Promise<TeamSummary> {
    const res = await api.post<ApiResponse<TeamSummary>>("/teams", payload);
    if (!res.data.data) throw new Error("Gagal membuat tim.");
    return res.data.data;
}

export async function deleteTeam(teamId: string): Promise<void> {
    await api.delete(`/teams/${teamId}`);
}

export async function inviteTeamMember(teamId: string, identifier: string, role: Exclude<TeamRole, "owner">): Promise<void> {
    await api.post(`/teams/${teamId}/members`, { identifier, role });
}

export async function removeTeamMember(teamId: string, userId: string): Promise<void> {
    await api.delete(`/teams/${teamId}/members`, { params: { userId } });
}

export async function shareSnippetToTeam(teamId: string, snippetId: string): Promise<void> {
    await api.post(`/teams/${teamId}/snippets`, { snippetId });
}

export async function unshareSnippetFromTeam(teamId: string, snippetId: string): Promise<void> {
    await api.delete(`/teams/${teamId}/snippets`, { params: { snippetId } });
}
