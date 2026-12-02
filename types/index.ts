import type { ReactNode } from "react";

export type User = {
    id: string;
    username: string;
    email: string;
    avatar_url: string | null;
    created_at: string;
};

export type PublicAuthor = {
    username: string;
    avatar_url: string | null;
};

export type Tag = {
    id: string;
    name: string;
    slug: string;
};

export type Snippet = {
    id: string;
    user_id?: string;
    forked_from: string | null;
    title: string;
    description: string;
    code?: string;
    language: string;
    is_public: boolean;
    slug: string | null;
    created_at: string;
    updated_at?: string;
    tags?: Tag[];
    author?: PublicAuthor | null;
};

export type PublicSnippetDetail = Snippet & {
    code: string;
    fork_count: number;
    author: PublicAuthor | null;
};

export type VisibilityFilter = "all" | "public" | "private";

export type SnippetFilters = {
    q?: string;
    language?: string;
    tag?: string;
    visibility?: VisibilityFilter;
    page?: number;
    limit?: number;
};

export type SnippetPayload = {
    title: string;
    description: string;
    code: string;
    language: string;
    is_public: boolean;
    tags?: string[];
};

export type SnippetQueryState = {
    settledKey: string | null;
    snippets: Snippet[];
    meta: PaginationMeta | null;
    error: string | null;
};

export type AuthPayload = {
    id: string;
    email: string;
};

export type AuthContextValue = {
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;
    setSessionUser: (user: User) => void;
    logout: (redirect?: boolean) => Promise<void>;
    refreshSession: () => Promise<void>;
};

export type PaginationMeta = {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
};

export type ApiResponse<T> = {
    success: boolean;
    message?: string;
    data?: T;
    error?: string;
    errors?: Record<string, string[] | undefined>;
    meta?: PaginationMeta;
};

export type PostgrestLikeError = {
    code?: string;
    message?: string;
};

export type RateLimitEntry = {
    count: number;
    resetAt: number;
};

export type RateLimitConfig = {
    limit: number;
    windowMs: number;
};

export type SnippetTagRow = {
    snippet_id: string;
    tag: Tag | Tag[] | null;
};

export type LanguageOption = {
    value: string;
    label: string;
};

export type DrawerNavItem = {
    label: string;
    value: VisibilityFilter;
    href: string;
};

export type NavLinkItem = {
    label: string;
    href: string;
    matchPrefixes: readonly string[];
    requiresAuth?: boolean;
};

export type RouteIdParams = {
    params: Promise<{
        id: string;
    }>;
};

export type RouteSlugParams = {
    params: Promise<{
        slug: string;
    }>;
};

export type RouteUsernameParams = {
    params: Promise<{
        username: string;
    }>;
};

export type LanguageStat = {
    language: string;
    count: number;
};

export type TagStat = {
    name: string;
    slug: string;
    count: number;
};

export type PublicProfileData = {
    user: {
        username: string;
        avatar_url: string | null;
        created_at: string;
    };
    stats: {
        publicCount: number;
        totalForksReceived: number;
        languageCount: number;
        topLanguages: LanguageStat[];
    };
    snippets: Snippet[];
};

export type GistFilePreview = {
    filename: string;
    title: string;
    description: string;
    language: string;
    code: string;
    tags: string[];
    size: number;
};

export type GistImportPreview = {
    gistId: string;
    htmlUrl: string;
    ownerLogin: string | null;
    description: string;
    files: GistFilePreview[];
};

export type MonthlyActivityPoint = {
    month: string;
    label: string;
    count: number;
};

export type DashboardAnalytics = {
    summary: {
        totalSnippets: number;
        publicSnippets: number;
        privateSnippets: number;
        forkedByMe: number;
        totalForksReceived: number;
        totalLinesOfCode: number;
        uniqueLanguages: number;
    };
    languages: LanguageStat[];
    topTags: TagStat[];
    monthlyActivity: MonthlyActivityPoint[];
    topForkedSnippets: Array<{
        id: string;
        title: string;
        slug: string | null;
        language: string;
        forkCount: number;
    }>;
};

export type ChildrenProps = {
    children: ReactNode;
};

export type CollectionItem = {
    id: string;
    name: string;
    description: string;
    is_public: boolean;
    created_at: string;
    updated_at: string;
    snippet_count: number;
    snippet_ids: string[];
};

export type SnippetVersion = {
    id: string;
    snippet_id: string;
    version_number: number;
    title: string;
    description: string;
    code: string;
    language: string;
    created_at: string;
};

export type TeamRole = "owner" | "editor" | "viewer";

export type TeamSummary = {
    id: string;
    name: string;
    slug: string;
    description: string;
    owner_id: string;
    role: TeamRole;
    member_count: number;
    snippet_count: number;
    created_at: string;
};

export type TeamMember = {
    user_id: string;
    username: string;
    email: string;
    role: TeamRole;
    joined_at: string;
};

export type TeamDetail = TeamSummary & {
    members: TeamMember[];
    snippets: Snippet[];
};
