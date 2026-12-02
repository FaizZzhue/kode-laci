import { createClient } from "@supabase/supabase-js";
import { nanoid } from "nanoid";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !serviceKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_KEY in environment.");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey);

function slugify(text) {
    const slug = text
        .toLowerCase()
        .trim()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 50);
    return slug || "snippet";
}

const LANGUAGE_SNIPPETS = [
    {
        language: "javascript",
        title: "Fetch with Timeout & Exponential Retry",
        description:
            "Helper fetch modern dengan AbortController timeout dan retry eksponensial untuk request API yang tahan gangguan jaringan.",
        tags: ["javascript", "fetch", "async", "retry"],
        code: `export async function fetchWithRetry(url, options = {}, { retries = 3, timeoutMs = 5000 } = {}) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);

      if (!response.ok && response.status >= 500 && attempt < retries) {
        throw new Error(\`Server error: \${response.status}\`);
      }
      return response;
    } catch (error) {
      clearTimeout(timer);
      if (attempt === retries) throw error;
      await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
    }
  }
}`,
    },
    {
        language: "tsx",
        title: "React Accessible Copyable Command Chip",
        description:
            "Komponen React TSX ringan untuk menampilkan perintah terminal yang bisa disalin sekali klik lengkap dengan status feedback aksesibel.",
        tags: ["react", "tsx", "clipboard", "ui"],
        code: `"use client";

import { useState } from "react";

type CommandChipProps = {
  command: string;
  label?: string;
};

export function CommandChip({ command, label = "Salin perintah" }: CommandChipProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(command);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Perintah tersalin" : label}
      className="inline-flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-xs"
    >
      <code>$ {command}</code>
      <span className="text-emerald-600">{copied ? "Tersalin" : "Copy"}</span>
    </button>
  );
}`,
    },
    {
        language: "jsx",
        title: "React Debounced Search Input",
        description:
            "Komponen input pencarian JSX dengan debounce internal dan tombol reset cepat untuk menyaring daftar data tanpa membanjiri API.",
        tags: ["react", "jsx", "search", "debounce"],
        code: `import { useEffect, useState } from "react";

export function SearchField({ onSearch, delay = 280, placeholder = "Cari snippet..." }) {
  const [value, setValue] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(value.trim());
    }, delay);
    return () => clearTimeout(timer);
  }, [value, delay, onSearch]);

  return (
    <div className="relative flex items-center">
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border px-3 py-2 text-sm"
      />
      {value && (
        <button
          type="button"
          onClick={() => setValue("")}
          className="absolute right-2 text-xs text-neutral-500"
        >
          Reset
        </button>
      )}
    </div>
  );
}`,
    },
    {
        language: "go",
        title: "Go Graceful HTTP Server Shutdown",
        description:
            "Pola server HTTP Go dengan context timeout agar seluruh request aktif selesai dengan aman sebelum proses berhenti.",
        tags: ["go", "http", "backend", "concurrency"],
        code: `package main

import (
	"context"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
)

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusOK)
		_, _ = w.Write([]byte("ok"))
	})

	srv := &http.Server{Addr: ":8080", Handler: mux, ReadHeaderTimeout: 5 * time.Second}

	go func() {
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("server error: %v", err)
		}
	}()

	stop := make(chan os.Signal, 1)
	signal.Notify(stop, syscall.SIGINT, syscall.SIGTERM)
	<-stop

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = srv.Shutdown(ctx)
}`,
    },
    {
        language: "rust",
        title: "Rust Thread-Safe TTL In-Memory Cache",
        description:
            "Cache in-memory berbasis HashMap dan RwLock dengan masa kedaluwarsa otomatis per entry menggunakan std::time::Instant.",
        tags: ["rust", "cache", "concurrency", "backend"],
        code: `use std::collections::HashMap;
use std::hash::Hash;
use std::sync::RwLock;
use std::time::{Duration, Instant};

pub struct TtlCache<K, V> {
    store: RwLock<HashMap<K, (V, Instant)>>,
}

impl<K: Eq + Hash, V: Clone> TtlCache<K, V> {
    pub fn new() -> Self {
        Self { store: RwLock::new(HashMap::new()) }
    }

    pub fn insert(&self, key: K, value: V, ttl: Duration) {
        if let Ok(mut map) = self.store.write() {
            map.insert(key, (value, Instant::now() + ttl));
        }
    }

    pub fn get(&self, key: &K) -> Option<V> {
        let map = self.store.read().ok()?;
        let (val, expires_at) = map.get(key)?;
        (Instant::now() < *expires_at).then(|| val.clone())
    }
}`,
    },
    {
        language: "java",
        title: "Java 21 Generic Pagination Record",
        description:
            "Record immutable untuk membungkus respons halaman API beserta kalkulasi otomatis totalPages dan status navigasi.",
        tags: ["java", "pagination", "api", "clean-code"],
        code: `import java.util.List;

public record PageResult<T>(
    List<T> items,
    int page,
    int limit,
    long total
) {
    public int totalPages() {
        return limit <= 0 ? 0 : (int) Math.ceil((double) total / limit);
    }

    public boolean hasNext() {
        return page < totalPages();
    }

    public boolean hasPrevious() {
        return page > 1;
    }

    public static <T> PageResult<T> of(List<T> items, int page, int limit, long total) {
        return new PageResult<>(List.copyOf(items), Math.max(1, page), Math.max(1, limit), Math.max(0, total));
    }
}`,
    },
    {
        language: "php",
        title: "PHP HMAC-SHA256 Webhook Verifier",
        description:
            "Verifikasi tanda tangan webhook secara aman menggunakan hash_equals untuk mencegah timing attack di PHP 8+.",
        tags: ["php", "security", "webhook", "hmac"],
        code: `<?php

declare(strict_types=1);

function verifyWebhookSignature(string $rawPayload, string $signatureHeader, string $secret): bool
{
    if ($signatureHeader === '' || $secret === '') {
        return false;
    }

    $provided = str_starts_with($signatureHeader, 'sha256=')
        ? substr($signatureHeader, 7)
        : $signatureHeader;

    $expected = hash_hmac('sha256', $rawPayload, $secret);

    return hash_equals($expected, $provided);
}`,
    },
    {
        language: "csharp",
        title: "C# Generic Result Pattern Helper",
        description:
            "Pola Result<T> ringkas di C# untuk menangani keberhasilan dan kegagalan domain logic tanpa bergantung pada exception.",
        tags: ["csharp", "dotnet", "result-pattern", "architecture"],
        code: `public readonly record struct Result<T>(bool IsSuccess, T? Value, string? Error)
{
    public static Result<T> Ok(T value) => new(true, value, null);
    public static Result<T> Fail(string error) => new(false, default, error);

    public TResult Match<TResult>(Func<T, TResult> onSuccess, Func<string, TResult> onFailure) =>
        IsSuccess && Value is not null
            ? onSuccess(Value)
            : onFailure(Error ?? "Unknown error");
}`,
    },
    {
        language: "cpp",
        title: "C++20 RAII Scoped Benchmark Timer",
        description:
            "Utilitas RAII berbasis std::chrono::steady_clock untuk mengukur durasi eksekusi blok kode secara otomatis saat keluar scope.",
        tags: ["cpp", "performance", "benchmark", "raii"],
        code: `#include <chrono>
#include <iostream>
#include <string_view>

class ScopedTimer {
public:
    explicit ScopedTimer(std::string_view label)
        : label_(label), start_(std::chrono::steady_clock::now()) {}

    ~ScopedTimer() {
        const auto end = std::chrono::steady_clock::now();
        const auto us = std::chrono::duration_cast<std::chrono::microseconds>(end - start_).count();
        std::cout << "[" << label_ << "] " << us << " us\\n";
    }

private:
    std::string_view label_;
    std::chrono::steady_clock::time_point start_;
};`,
    },
    {
        language: "c",
        title: "C Safe Growing String Buffer",
        description:
            "Implementasi dynamic string builder di C dengan pengecekan overflow kapasitas agar terhindar dari buffer overrun.",
        tags: ["c", "memory", "string", "systems"],
        code: `#include <stdlib.h>
#include <string.h>

typedef struct {
    char *data;
    size_t len;
    size_t cap;
} StrBuf;

int strbuf_append(StrBuf *sb, const char *text) {
    size_t add = strlen(text);
    if (sb->len + add + 1 > sb->cap) {
        size_t next_cap = sb->cap ? sb->cap * 2 : 64;
        while (next_cap < sb->len + add + 1) next_cap *= 2;
        char *next = realloc(sb->data, next_cap);
        if (!next) return -1;
        sb->data = next;
        sb->cap = next_cap;
    }
    memcpy(sb->data + sb->len, text, add + 1);
    sb->len += add;
    return 0;
}`,
    },
    {
        language: "ruby",
        title: "Ruby Sliding Window Rate Limiter",
        description:
            "Class Ruby ringkas untuk membatasi jumlah request per kunci dalam jendela waktu tertentu berbasis monotonic clock.",
        tags: ["ruby", "rate-limit", "backend"],
        code: `class SlidingRateLimiter
  def initialize(limit:, window_seconds:)
    @limit = limit
    @window = window_seconds
    @hits = Hash.new { |h, k| h[k] = [] }
  end

  def allow?(key)
    now = Process.clock_gettime(Process::CLOCK_MONOTONIC)
    timestamps = @hits[key].reject! { |t| now - t > @window } || @hits[key]
    return false if timestamps.size >= @limit

    timestamps << now
    true
  end
end`,
    },
    {
        language: "swift",
        title: "Swift Async JSON API Client",
        description:
            "Fungsi generik Swift Concurrency dengan URLSession dan JSONDecoder untuk mengambil data API secara type-safe.",
        tags: ["swift", "ios", "async-await", "networking"],
        code: `import Foundation

enum ApiError: Error {
    case invalidResponse
    case httpStatus(Int)
}

func fetchJSON<T: Decodable>(_ url: URL, as type: T.Type) async throws -> T {
    let (data, response) = try await URLSession.shared.data(from: url)
    guard let http = response as? HTTPURLResponse else {
        throw ApiError.invalidResponse
    }
    guard (200...299).contains(http.statusCode) else {
        throw ApiError.httpStatus(http.statusCode)
    }

    let decoder = JSONDecoder()
    decoder.keyDecodingStrategy = .convertFromSnakeCase
    return try decoder.decode(T.self, from: data)
}`,
    },
    {
        language: "kotlin",
        title: "Kotlin Flow Debounced Search Pipeline",
        description:
            "Pipeline Coroutine Flow untuk pencarian real-time di Android/Kotlin dengan debounce, distinctUntilChanged, dan flatMapLatest.",
        tags: ["kotlin", "coroutines", "flow", "android"],
        code: `import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.flow.*

@OptIn(FlowPreview::class)
fun <T> Flow<String>.searchPipeline(
    debounceMs: Long = 260L,
    loader: suspend (String) -> T
): Flow<T> = this
    .map { it.trim() }
    .debounce(debounceMs)
    .distinctUntilChanged()
    .flatMapLatest { query ->
        flow { emit(loader(query)) }
    }`,
    },
    {
        language: "dart",
        title: "Dart Sealed ApiResult Mapper",
        description:
            "Sealed class Dart 3 untuk memodelkan state hasil API (Success/Failure) dengan pattern matching exhaustif di Flutter.",
        tags: ["dart", "flutter", "sealed-class", "architecture"],
        code: `sealed class ApiResult<T> {
  const ApiResult();
}

final class ApiSuccess<T> extends ApiResult<T> {
  final T data;
  const ApiSuccess(this.data);
}

final class ApiFailure<T> extends ApiResult<T> {
  final String message;
  final int? statusCode;
  const ApiFailure(this.message, {this.statusCode});
}

R foldResult<T, R>(
  ApiResult<T> result, {
  required R Function(T data) onSuccess,
  required R Function(String message) onFailure,
}) => switch (result) {
  ApiSuccess(:final data) => onSuccess(data),
  ApiFailure(:final message) => onFailure(message),
};`,
    },
    {
        language: "html",
        title: "HTML5 Native Accessible Command Dialog",
        description:
            "Markup dialog pencarian native HTML5 (<dialog>) dengan dukungan keyboard Escape, label ARIA, dan struktur semantik bersih.",
        tags: ["html", "accessibility", "dialog", "semantic"],
        code: `<dialog id="command-dialog" aria-labelledby="cmd-title" class="rounded-lg border p-0">
  <form method="dialog" class="flex flex-col gap-3 p-4">
    <div class="flex items-center justify-between border-b pb-2">
      <h2 id="cmd-title" class="font-mono text-xs uppercase">Cari Snippet</h2>
      <button type="submit" aria-label="Tutup dialog">Esc</button>
    </div>
    <label for="cmd-input" class="sr-only">Kata kunci snippet</label>
    <input
      id="cmd-input"
      type="search"
      autocomplete="off"
      placeholder="Ketik potongan kata (mis. reac, sql)..."
      autofocus
    />
  </form>
</dialog>`,
    },
    {
        language: "css",
        title: "Modern CSS Fluid Grid & Hairline Surface",
        description:
            "Utilitas CSS modern memakai CSS Grid auto-fill, color-mix, dan container query untuk katalog kartu developer yang rapi.",
        tags: ["css", "grid", "responsive", "design-system"],
        code: `.catalogue-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 19rem), 1fr));
  gap: 1rem;
}

.hairline-surface {
  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  background: color-mix(in srgb, Canvas 94%, CanvasText 6%);
  border-radius: 0.375rem;
  transition: border-color 180ms ease;
}

.hairline-surface:hover {
  border-color: color-mix(in srgb, currentColor 30%, transparent);
}`,
    },
    {
        language: "bash",
        title: "Safe PostgreSQL Backup & Rotation Script",
        description:
            "Script Bash strict-mode (set -euo pipefail) untuk backup database PostgreSQL terkompresi beserta rotasi arsip otomatis 7 hari.",
        tags: ["bash", "shell", "postgres", "devops"],
        code: `#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="\${BACKUP_DIR:-./backups}"
RETENTION_DAYS="\${RETENTION_DAYS:-7}"
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT_FILE="\${BACKUP_DIR}/kodelaci-\${STAMP}.sql.gz"

mkdir -p "\${BACKUP_DIR}"
pg_dump "\${DATABASE_URL:?DATABASE_URL wajib diisi}" | gzip -9 > "\${OUT_FILE}"
find "\${BACKUP_DIR}" -type f -name "*.sql.gz" -mtime "+\${RETENTION_DAYS}" -delete

echo "Backup selesai: \${OUT_FILE}"`,
    },
    {
        language: "json",
        title: "Strict Next.js App Router tsconfig.json",
        description:
            "Konfigurasi TypeScript strict siap produksi untuk proyek Next.js App Router dengan path alias @/* dan bundler resolution.",
        tags: ["json", "typescript", "nextjs", "config"],
        code: `{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "esnext"],
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx"],
  "exclude": ["node_modules"]
}`,
    },
    {
        language: "yaml",
        title: "GitHub Actions CI for Typecheck, Lint & Build",
        description:
            "Workflow GitHub Actions ringkas untuk memverifikasi unit test, TypeScript, ESLint, dan Next.js build pada setiap Pull Request.",
        tags: ["yaml", "ci-cd", "github-actions", "devops"],
        code: `name: Quality Gates

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npx tsc --noEmit
      - run: npm run lint
      - run: npm run build`,
    },
    {
        language: "markdown",
        title: "Pull Request & Architecture Review Template",
        description:
            "Template Markdown ringkas untuk dokumentasi Pull Request agar reviewer langsung memahami konteks, perubahan, dan bukti verifikasi.",
        tags: ["markdown", "documentation", "git", "workflow"],
        code: `## Ringkasan Perubahan
- Menjelaskan masalah yang diselesaikan secara singkat dan terukur.

## Daftar Modul Terdampak
- \`app/\` — Perubahan halaman atau route handler
- \`components/\` — Pembaruan komponen UI

## Bukti Verifikasi
- [ ] \`npm test\` lulus tanpa kegagalan
- [ ] \`npx tsc --noEmit\` bebas error
- [ ] \`npm run lint\` & \`npm run build\` sukses

## Catatan Risiko / Rollback
- Tidak ada migrasi skema breaking; aman di-revert langsung.`,
    },
];

async function attachTags(snippetId, rawTags) {
    for (const raw of rawTags) {
        const name = raw.trim().toLowerCase().slice(0, 30);
        const slug = slugify(name).slice(0, 35);
        if (!name || !slug) continue;

        const { data: tagRow, error: tagErr } = await supabase
            .from("tags")
            .upsert({ name, slug }, { onConflict: "slug" })
            .select("id")
            .single();

        if (tagErr || !tagRow) {
            console.warn(`Skip tag "${name}":`, tagErr?.message);
            continue;
        }

        await supabase
            .from("snippet_tags")
            .upsert(
                { snippet_id: snippetId, tag_id: tagRow.id },
                { onConflict: "snippet_id,tag_id" }
            );
    }
}

async function main() {
    const argUser = process.argv.find((a) => a.startsWith("--username="));
    const targetUsername = argUser ? argUser.split("=")[1] : "afaizyr";

    const { data: user, error: userErr } = await supabase
        .from("users")
        .select("id, username")
        .eq("username", targetUsername)
        .single();

    if (userErr || !user) {
        console.error(`User "${targetUsername}" not found:`, userErr?.message);
        process.exit(1);
    }

    const { data: existing, error: exErr } = await supabase
        .from("snippets")
        .select("language")
        .eq("user_id", user.id)
        .eq("is_public", true);

    if (exErr) {
        console.error("Failed reading existing snippets:", exErr.message);
        process.exit(1);
    }

    const existingLangs = new Set((existing ?? []).map((row) => row.language.toLowerCase()));
    let inserted = 0;
    let skipped = 0;

    for (const item of LANGUAGE_SNIPPETS) {
        if (existingLangs.has(item.language)) {
            skipped += 1;
            continue;
        }

        const slug = `${slugify(item.title)}-${nanoid(6).toLowerCase()}`;
        const { data: created, error: insErr } = await supabase
            .from("snippets")
            .insert({
                user_id: user.id,
                title: item.title,
                description: item.description,
                code: item.code,
                language: item.language,
                is_public: true,
                slug,
            })
            .select("id, language, slug")
            .single();

        if (insErr || !created) {
            console.error(`Failed inserting ${item.language}:`, insErr?.message);
            continue;
        }

        await attachTags(created.id, item.tags);
        inserted += 1;
        console.log(`+ [${created.language}] ${item.title} -> /s/${created.slug}`);
    }

    const { data: finalRows } = await supabase
        .from("snippets")
        .select("language")
        .eq("user_id", user.id)
        .eq("is_public", true);

    const distinctLangs = [...new Set((finalRows ?? []).map((r) => r.language))].sort();
    console.log(
        `\nDone for @${user.username}: inserted=${inserted}, skipped=${skipped}, total_public=${finalRows?.length ?? 0}, languages=${distinctLangs.length}/23`
    );
    console.log("Covered languages:", distinctLangs.join(", "));
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});
