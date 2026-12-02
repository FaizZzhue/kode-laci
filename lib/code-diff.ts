export type DiffLineType = "same" | "added" | "removed";

export type DiffLine = {
    type: DiffLineType;
    text: string;
};

export function computeLineDiff(oldCode: string, newCode: string): DiffLine[] {
    const oldLines = oldCode.split(/\r?\n/);
    const newLines = newCode.split(/\r?\n/);

    // Guard against quadratic memory on very large files
    if (oldLines.length * newLines.length > 120_000) {
        return [
            ...oldLines.map((text): DiffLine => ({ type: "removed", text })),
            ...newLines.map((text): DiffLine => ({ type: "added", text })),
        ];
    }

    const m = oldLines.length;
    const n = newLines.length;
    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));

    for (let i = m - 1; i >= 0; i -= 1) {
        for (let j = n - 1; j >= 0; j -= 1) {
            if (oldLines[i] === newLines[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
            else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
    }

    const result: DiffLine[] = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
        if (oldLines[i] === newLines[j]) {
            result.push({ type: "same", text: oldLines[i] });
            i += 1;
            j += 1;
        } else if (dp[i + 1][j] >= dp[i][j + 1]) {
            result.push({ type: "removed", text: oldLines[i] });
            i += 1;
        } else {
            result.push({ type: "added", text: newLines[j] });
            j += 1;
        }
    }

    while (i < m) { result.push({ type: "removed", text: oldLines[i] }); i += 1; }
    while (j < n) { result.push({ type: "added", text: newLines[j] }); j += 1; }
    return result;
}
