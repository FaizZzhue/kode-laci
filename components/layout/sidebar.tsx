"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Code2, Compass, Globe, Lock, Plus } from "lucide-react";
import { DRAWER_TABS } from "@/constants/navigation";
import { cn } from "@/lib/utils";
import type { VisibilityFilter } from "@/types";
import type { SidebarProps } from "@/types/components";

const TAB_ICONS: Record<VisibilityFilter, typeof Code2> = {
    all: Code2,
    public: Globe,
    private: Lock,
};

export default function Sidebar({
    visibility = "all",
    onVisibilityChange,
    totalSnippets,
}: SidebarProps) {
    const pathname = usePathname();

    return (
        <aside className="w-full shrink-0 lg:w-56">
            <div className="sticky top-20 space-y-5">
                <div className="space-y-3 border-b border-border pb-4 lg:border-b-0 lg:border-r lg:pr-5">
                    <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Indeks Laci
                        </span>
                        {typeof totalSnippets === "number" && (
                            <span className="font-mono text-[11px] text-muted-foreground">
                                {totalSnippets}
                            </span>
                        )}
                    </div>

                    <nav className="flex flex-col gap-0.5" aria-label="Navigasi laci">
                        {DRAWER_TABS.map((item) => {
                            const Icon = TAB_ICONS[item.value];
                            const isActive =
                                pathname === "/dashboard" && visibility === item.value;

                            if (onVisibilityChange && pathname === "/dashboard") {
                                return (
                                    <button
                                        key={item.value}
                                        type="button"
                                        onClick={() => onVisibilityChange(item.value)}
                                        className={cn(
                                            "flex items-center gap-2.5 border-l-2 px-3 py-2 text-left text-sm font-medium transition-colors",
                                            isActive
                                                ? "border-primary bg-surface/80 text-foreground"
                                                : "border-transparent text-muted-foreground hover:border-border hover:text-foreground"
                                        )}
                                    >
                                        <Icon className="h-3.5 w-3.5" />
                                        <span>{item.label}</span>
                                    </button>
                                );
                            }

                            return (
                                <Link
                                    key={item.value}
                                    href={item.href}
                                    className="flex items-center gap-2.5 border-l-2 border-transparent px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-border hover:text-foreground"
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="space-y-2 border-t border-border pt-4">
                        <Link
                            href="/snippets/new"
                            className="flex w-full items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Simpan Kode Baru</span>
                        </Link>
                        <Link
                            href="/#explore"
                            className="flex w-full items-center justify-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                        >
                            <Compass className="h-3.5 w-3.5" />
                            <span>Jelajah Publik</span>
                        </Link>
                    </div>
                </div>
            </div>
        </aside>
    );
}
