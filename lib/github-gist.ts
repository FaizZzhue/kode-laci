import { SUPPORTED_LANGUAGES } from "@/constants/languages";
import type { GistFilePreview, GistImportPreview } from "@/types";

const SUPPORTED_LANGUAGE_SET = new Set(SUPPORTED_LANGUAGES.map((item) => item.value));
const GIST_ID_PATTERN = /^[a-f0-9]{16,40}$/i;

const EXT_TO_LANGUAGE: Record<string, string> = {
    ts: "typescript", mts: "typescript", cts: "typescript",
    js: "javascript", mjs: "javascript", cjs: "javascript",
    tsx: "tsx", jsx: "jsx", py: "python", sql: "sql",
    go: "go", rs: "rust", java: "java", php: "php",
    cs: "csharp", cpp: "cpp", cc: "cpp", cxx: "cpp", hpp: "cpp",
    c: "c", h: "c", rb: "ruby", swift: "swift", kt: "kotlin",
    dart: "dart", html: "html", htm: "html", css: "css",
    sh: "bash", bash: "bash", zsh: "bash",
    json: "json", yml: "yaml", yaml: "yaml", md: "markdown",
};

const NAME_TO_LANGUAGE: Record<string, string> = {
    typescript: "typescript", javascript: "javascript", tsx: "tsx", jsx: "jsx",
    python: "python", sql: "sql", go: "go", rust: "rust", java: "java",
    php: "php", "c#": "csharp", csharp: "csharp", "c++": "cpp", cpp: "cpp",
    c: "c", ruby: "ruby", swift: "swift", kotlin: "kotlin", dart: "dart",
    html: "html", css: "css", shell: "bash", bash: "bash",
    json: "json", yaml: "yaml", markdown: "markdown",
};

export function parseGistId(input: string): string | null {
    const trimmed = input.trim();
    if (!trimmed) return null;
    if (GIST_ID_PATTERN.test(trimmed)) return trimmed.toLowerCase();

    try {
        const parsed = new URL(trimmed);
        if (parsed.hostname !== "gist.github.com" && parsed.hostname !== "api.github.com") return null;
        const segments = parsed.pathname.split("/").filter(Boolean);
        const candidate = segments[segments.length - 1];
        if (candidate && GIST_ID_PATTERN.test(candidate)) return candidate.toLowerCase();
    } catch {
        return null;
    }

    return null;
}

export function mapGistLanguage(githubLang: string | null | undefined, filename: string): string {
    const ext = filename.includes(".") ? filename.split(".").pop()?.toLowerCase() ?? "" : "";
    if (ext && EXT_TO_LANGUAGE[ext]) return EXT_TO_LANGUAGE[ext];

    const normalized = (githubLang ?? "").trim().toLowerCase();
    if (normalized && NAME_TO_LANGUAGE[normalized]) return NAME_TO_LANGUAGE[normalized];
    if (SUPPORTED_LANGUAGE_SET.has(normalized)) return normalized;
    return "plaintext";
}

type GitHubGistApiResponse = {
    id: string;
    html_url: string;
    description: string | null;
    owner?: { login?: string } | null;
    files?: Record<string, { filename?: string; language?: string | null; content?: string; size?: number; truncated?: boolean }>;
};

export async function fetchGitHubGistPreview(input: string): Promise<GistImportPreview> {
    const gistId = parseGistId(input);
    if (!gistId) {
        throw new Error("URL atau ID GitHub Gist tidak valid. Contoh: https://gist.github.com/user/<id>");
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
        const res = await fetch(`https://api.github.com/gists/${gistId}`, {
            headers: { Accept: "application/vnd.github+json", "User-Agent": "KodeLaci-App" },
            signal: controller.signal,
            cache: "no-store",
        });

        if (res.status === 404) throw new Error("GitHub Gist tidak ditemukan atau bersifat secret tanpa akses.");
        if (res.status === 403) throw new Error("Batas akses GitHub API tercapai. Coba beberapa saat lagi.");
        if (!res.ok) throw new Error(`Gagal mengambil GitHub Gist (HTTP ${res.status}).`);

        const data = (await res.json()) as GitHubGistApiResponse;
        const rawFiles = Object.values(data.files ?? {}).slice(0, 10);
        const gistDesc = (data.description ?? "").trim();

        const files: GistFilePreview[] = rawFiles
            .filter((file) => typeof file.content === "string" && file.content.trim().length > 0)
            .map((file) => {
                const filename = (file.filename ?? "snippet.txt").trim();
                const language = mapGistLanguage(file.language, filename);
                const baseTitle = filename.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || filename;
                const title = baseTitle.slice(0, 100);
                const fallbackDesc = `Diimpor dari GitHub Gist (${filename}) milik ${data.owner?.login ?? "komunitas"}.`;
                const description = (gistDesc.length >= 10 ? gistDesc : fallbackDesc).slice(0, 500);
                const code = (file.content ?? "").slice(0, 50_000);
                const tags = Array.from(new Set(["gist", language].filter((t) => t !== "plaintext")));

                return { filename, title: title.length >= 3 ? title : `Gist ${title}`, description, language, code, tags, size: file.size ?? code.length };
            });

        if (files.length === 0) throw new Error("Gist tidak memiliki file kode teks yang dapat diimpor.");

        return {
            gistId: data.id,
            htmlUrl: data.html_url,
            ownerLogin: data.owner?.login ?? null,
            description: gistDesc,
            files,
        };
    } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
            throw new Error("Koneksi ke GitHub Gist timeout. Coba lagi.");
        }
        throw err;
    } finally {
        clearTimeout(timeout);
    }
}
