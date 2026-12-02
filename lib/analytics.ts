import type { DashboardAnalytics, LanguageStat, MonthlyActivityPoint, Tag, TagStat } from "@/types";

export interface AnalyticsSnippetRow {
    id: string;
    title: string;
    slug: string | null;
    language: string;
    is_public: boolean;
    forked_from: string | null;
    code: string;
    created_at: string;
}

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"] as const;

function buildLastSixMonths(now: Date): MonthlyActivityPoint[] {
    const points: MonthlyActivityPoint[] = [];
    for (let offset = 5; offset >= 0; offset -= 1) {
        const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
        const year = d.getUTCFullYear();
        const monthNum = d.getUTCMonth();
        const monthKey = `${year}-${String(monthNum + 1).padStart(2, "0")}`;
        points.push({
            month: monthKey,
            label: `${SHORT_MONTHS[monthNum]} ${String(year).slice(-2)}`,
            count: 0,
        });
    }
    return points;
}

export function computeDashboardAnalytics(
    snippets: readonly AnalyticsSnippetRow[],
    tagMap: Map<string, Tag[]>,
    forkCountsById: Map<string, number>,
    now: Date = new Date()
): DashboardAnalytics {
    let publicSnippets = 0;
    let privateSnippets = 0;
    let forkedByMe = 0;
    let totalForksReceived = 0;
    let totalLinesOfCode = 0;

    const langCounts = new Map<string, number>();
    const tagCounts = new Map<string, TagStat>();
    const monthlyActivity = buildLastSixMonths(now);
    const monthIndex = new Map(monthlyActivity.map((pt, idx) => [pt.month, idx]));

    for (const row of snippets) {
        if (row.is_public) publicSnippets += 1;
        else privateSnippets += 1;

        if (row.forked_from) forkedByMe += 1;

        const incomingForks = forkCountsById.get(row.id) ?? 0;
        totalForksReceived += incomingForks;
        totalLinesOfCode += row.code ? row.code.split(/\r?\n/).length : 0;

        langCounts.set(row.language, (langCounts.get(row.language) ?? 0) + 1);

        const createdMonth = row.created_at.slice(0, 7);
        const mIdx = monthIndex.get(createdMonth);
        if (mIdx !== undefined) monthlyActivity[mIdx].count += 1;

        for (const tag of tagMap.get(row.id) ?? []) {
            const prev = tagCounts.get(tag.slug);
            if (prev) prev.count += 1;
            else tagCounts.set(tag.slug, { name: tag.name, slug: tag.slug, count: 1 });
        }
    }

    const languages: LanguageStat[] = Array.from(langCounts.entries())
        .map(([language, count]) => ({ language, count }))
        .sort((a, b) => b.count - a.count);

    const topTags: TagStat[] = Array.from(tagCounts.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

    const topForkedSnippets = snippets
        .map((row) => ({
            id: row.id,
            title: row.title,
            slug: row.slug,
            language: row.language,
            forkCount: forkCountsById.get(row.id) ?? 0,
        }))
        .filter((item) => item.forkCount > 0)
        .sort((a, b) => b.forkCount - a.forkCount)
        .slice(0, 5);

    return {
        summary: {
            totalSnippets: snippets.length,
            publicSnippets,
            privateSnippets,
            forkedByMe,
            totalForksReceived,
            totalLinesOfCode,
            uniqueLanguages: languages.length,
        },
        languages,
        topTags,
        monthlyActivity,
        topForkedSnippets,
    };
}
