import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeLineDiff } from "@/lib/code-diff";

describe("computeLineDiff", () => {
    it("identifies unchanged, removed, and added lines accurately", () => {
        const oldCode = "const a = 1;\nconst b = 2;\nexport { a, b };";
        const newCode = "const a = 1;\nconst b = 3;\nconst c = 4;\nexport { a, b };";

        const diff = computeLineDiff(oldCode, newCode);
        assert.deepEqual(diff, [
            { type: "same", text: "const a = 1;" },
            { type: "removed", text: "const b = 2;" },
            { type: "added", text: "const b = 3;" },
            { type: "added", text: "const c = 4;" },
            { type: "same", text: "export { a, b };" },
        ]);
    });

    it("marks all lines as same when code is identical", () => {
        const diff = computeLineDiff("line 1\nline 2", "line 1\nline 2");
        assert.ok(diff.every((line) => line.type === "same"));
        assert.equal(diff.length, 2);
    });
});
