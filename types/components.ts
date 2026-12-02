import type { PaginationMeta, Snippet, SnippetPayload, VisibilityFilter } from "@/types";
import type { VaultLockMode } from "@/types/reactbits";

export type AuthShellProps = {
    eyebrow: string;
    title: string;
    subtitle: string;
    mode?: VaultLockMode;
    children: React.ReactNode;
};

export type LogoProps = {
    className?: string;
};

export type SidebarProps = {
    visibility?: VisibilityFilter;
    onVisibilityChange?: (visibility: VisibilityFilter) => void;
    totalSnippets?: number;
    language?: string;
    onLanguageChange?: (language: string) => void;
};

export type CodeBlockProps = {
    code: string;
    language: string;
    title?: string;
    isPublic?: boolean;
};

export type CodeBlockFrameProps = CodeBlockProps & {
    highlightedHtml: string | null;
};

export type CopyButtonProps = {
    text: string;
    label?: string;
    className?: string;
    compact?: boolean;
};

export type ShareUrlButtonProps = {
    slug: string;
    compact?: boolean;
};

export type ForkButtonProps = {
    snippetId: string;
    authorUsername?: string | null;
    forkCount?: number;
    compact?: boolean;
};

export type SnippetCardProps = {
    snippet: Snippet;
    mode: "public" | "owner";
    onDelete?: (id: string) => void;
    isDeleting?: boolean;
    onTagClick?: (slug: string) => void;
    isExpanded?: boolean;
    onToggleExpand?: (id: string) => void;
    isHighlighted?: boolean;
    onHoverChange?: (id: string | null) => void;
    index?: number;
};

export type SnippetFormProps = {
    initialValues?: Partial<SnippetPayload>;
    submitLabel: string;
    heading?: string;
    subheading?: string;
    publicSlug?: string | null;
    onSubmit: (values: SnippetPayload) => Promise<void>;
    onCancel?: () => void;
};

export type PublicIndex3DSectionProps = {
    snippets: readonly Snippet[];
    meta: PaginationMeta | null;
    isLoading: boolean;
    error: string | null;
    debouncedQuery: string;
    language: string;
    tag: string;
    page: number;
    hasFilters: boolean;
    onLanguageChange: (language: string) => void;
    onTagSelect: (slug: string) => void;
    onClearTag: () => void;
    onResetFilters: () => void;
    onPageChange: (page: number) => void;
    onRefetch: () => void;
};
