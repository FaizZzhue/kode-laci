import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeDashboardAnalytics, type AnalyticsSnippetRow } from "@/lib/analytics";
import type { Tag } from "@/types";

describe("computeDashboardAnalytics", () => {
    it("computes summary, language breakdown, top tags, monthly activity, and top forks", () => {
        const snippets: AnalyticsSnippetRow[] = [
            {
                id: "s1", title: "TS Hook", slug: "ts-hook", language: "typescript",
                is_public: true, forked_from: null, code: "const a = 1;\nconst b = 2;", created_at: "2026-12-01T10:00:00Z",
            },
            {
                id: "s2", title: "SQL CTE", slug: "sql-cte", language: "sql",
                is_public: true, forked_from: "other", code: "SELECT 1;\nSELECT 2;\nSELECT 3;", created_at: "2026-11-15T10:00:00Z",
            },
            {
                id: "s3", title: "TS Draft", slug: null, language: "typescript",
                is_public: false, forked_from: null, code: "export const x = true;", created_at: "2026-12-02T10:00:00Z",
            },
        ];

        const tagMap = new Map<string, Tag[]>([
            ["s1", [{ id: "t1", name: "react", slug: "react" }, { id: "t2", name: "hooks", slug: "hooks" }]],
            ["s3", [{ id: "t1", name: "react", slug: "react" }]],
        ]);
        const forkCounts = new Map<string, number>([["s1", 4], ["s2", 1]]);

        const result = computeDashboardAnalytics(snippets, tagMap, forkCounts, new Date("2026-12-02T00:00:00Z"));

        assert.equal(result.summary.totalSnippets, 3);
        assert.equal(result.summary.publicSnippets, 2);
        assert.equal(result.summary.privateSnippets, 1);
        assert.equal(result.summary.forkedByMe, 1);
        assert.equal(result.summary.totalForksReceived, 5);
        assert.equal(result.summary.totalLinesOfCode, 6);
        assert.equal(result.summary.uniqueLanguages, 2);

        assert.equal(result.languages[0].language, "typescript");
        assert.equal(result.languages[0].count, 2);
        assert.equal(result.topTags[0].slug, "react");
        assert.equal(result.topTags[0].count, 2);
        assert.equal(result.monthlyActivity.length, 6);
        assert.equal(result.monthlyActivity[5].month, "2026-12");
        assert.equal(result.monthlyActivity[5].count, 2);
        assert.equal(result.monthlyActivity[4].count, 1);
        assert.equal(result.topForkedSnippets[0].id, "s1");
        assert.equal(result.topForkedSnippets[0].forkCount, 4);
    });
});
