import type { PaginationMeta, PublicSnippetDetail, Snippet, SnippetPayload, VisibilityFilter } from "@/types";
import type { CabinetDrawerConfig, PublicStageMode, VaultLockMode } from "@/types/reactbits";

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

export type HeroPaperPreviewProps = {
    isOpen: boolean;
    language: string;
    snippet: Snippet | null;
    currentIndex: number;
    totalCount: number;
    isLoading: boolean;
    onStep: (delta: -1 | 1) => void;
    onClose: () => void;
};

export type PublicSnippetInspectorProps = {
    snippet: Snippet | null;
    currentIndex: number;
    totalCount: number;
    onStep: (delta: -1 | 1) => void;
    onTagSelect: (slug: string) => void;
    onClose: () => void;
};

export type DashboardVaultHeroProps = {
    username?: string | null;
    visibility: VisibilityFilter;
    drawers: readonly CabinetDrawerConfig[];
    onSelectDrawer: (drawerId: string) => void;
};

export type SnippetCardActionsProps = {
    snippet: Snippet;
    mode: "public" | "owner";
    publicHref: string | null;
    isExpanded: boolean;
    isDeleting: boolean;
    confirmingDelete: boolean;
    onToggleExpand?: (id: string) => void;
    onDelete?: (id: string) => void;
    onConfirmDeleteChange: (next: boolean) => void;
};

export type SnippetFormHeaderProps = {
    heading: string;
    subheading?: string;
    title: string;
    language: string;
    isPublic: boolean;
    publicSlug?: string | null;
    previewSlug: string;
    lineCount: number;
};

export type HeroSectionProps = {
    isAuthenticated: boolean;
    drawers: readonly CabinetDrawerConfig[];
    language: string;
    searchInput: string;
    searchInputRef: React.RefObject<HTMLInputElement | null>;
    paperRaised: boolean;
    activePaperSnippet: Snippet | null;
    paperIndex: number;
    paperTotal: number;
    isLoading: boolean;
    onSearchChange: (value: string) => void;
    onSelectDrawer: (drawerId: string) => void;
    onSelectQuickLanguage: (value: string) => void;
    onTogglePaper: () => void;
    onStepPaper: (delta: -1 | 1) => void;
    onClosePaper: () => void;
};

export type PublicIndexHeaderProps = {
    mode: PublicStageMode;
    language: string;
    tag: string;
    debouncedQuery: string;
    hasFilters: boolean;
    totalCount?: number;
    onModeChange: (mode: PublicStageMode) => void;
    onLanguageChange: (language: string) => void;
    onClearTag: () => void;
    onResetFilters: () => void;
};

export type PublicIndexControlsProps = {
    snippets: readonly Snippet[];
    meta: PaginationMeta | null;
    mode: PublicStageMode;
    isAutoPlaying: boolean;
    page: number;
    safeSliderIndex: number;
    selectedId: string | null;
    onStep: (direction: -1 | 1) => void;
    onToggleAutoPlay: () => void;
    onToggleSelected: (snippetId: string) => void;
    onPickIndex: (index: number, snippetId: string) => void;
    onPageChange: (page: number) => void;
};

export type DashboardToolbarProps = {
    searchInput: string;
    searchInputRef: React.RefObject<HTMLInputElement | null>;
    language: string;
    tag: string;
    hasFilters: boolean;
    totalCount?: number;
    onSearchChange: (value: string) => void;
    onLanguageChange: (language: string) => void;
    onClearTag: () => void;
    onResetFilters: () => void;
};

export type SnippetTagInputProps = {
    tags: string[];
    tagInput: string;
    onTagInputChange: (value: string) => void;
    onKeyDown: (event: React.KeyboardEvent<HTMLInputElement>) => void;
    onAddTag: (value: string) => void;
    onRemoveTag: (tag: string) => void;
};

export type PublicSnippetHeroProps = {
    snippet: PublicSnippetDetail;
    langLabel: string;
    formattedDate: string;
    lineCount: number;
};
