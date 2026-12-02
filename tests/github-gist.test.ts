import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { mapGistLanguage, parseGistId } from "@/lib/github-gist";

describe("GitHub Gist helpers", () => {
    it("parses valid gist URLs and raw hex IDs", () => {
        const sampleId = "aa5a315d61ae9438b18d";
        assert.equal(parseGistId(sampleId), sampleId);
        assert.equal(parseGistId(`https://gist.github.com/octocat/${sampleId}`), sampleId);
        assert.equal(parseGistId(`https://gist.github.com/${sampleId}`), sampleId);
        assert.equal(parseGistId(`https://api.github.com/gists/${sampleId}`), sampleId);
    });

    it("rejects non-gist URLs and malformed IDs", () => {
        assert.equal(parseGistId("https://example.com/aa5a315d61ae9438b18d"), null);
        assert.equal(parseGistId("not-a-gist-id"), null);
        assert.equal(parseGistId(""), null);
    });

    it("maps GitHub file extensions and languages to KodeLaci languages", () => {
        assert.equal(mapGistLanguage("TypeScript", "hook.ts"), "typescript");
        assert.equal(mapGistLanguage("TypeScript", "Button.tsx"), "tsx");
        assert.equal(mapGistLanguage("C++", "bench.cpp"), "cpp");
        assert.equal(mapGistLanguage("Shell", "deploy.sh"), "bash");
        assert.equal(mapGistLanguage("C#", "service.cs"), "csharp");
        assert.equal(mapGistLanguage(null, "notes.unknown"), "plaintext");
    });
});
