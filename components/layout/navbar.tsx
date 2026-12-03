"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, Menu, Plus, Search, X } from "lucide-react";
import { KodeLaciLogo } from "@/components/brand/kodelaci-logo";
import { CommandSearchModal } from "@/components/layout/command-search-modal";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { PRIMARY_NAV_ITEMS } from "@/constants/navigation";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

export default function Navbar() {
    const { user, isAuthenticated, isLoading, logout } = useAuth();
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [activeSection, setActiveSection] = useState<string>("#hero");

    const visibleNavItems = PRIMARY_NAV_ITEMS.filter((item) => !item.requiresAuth || isAuthenticated);

    useEffect(() => {
        if (pathname !== "/") return;
        const syncHash = () => setActiveSection(window.location.hash || "#hero");
        syncHash();
        window.addEventListener("hashchange", syncHash);
        return () => window.removeEventListener("hashchange", syncHash);
    }, [pathname]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            const isEditable = target && (
                target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable
            );
            if ((event.key === "k" || event.key === "K") && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                setSearchOpen((prev) => !prev);
            } else if (event.key === "/" && !isEditable && !event.metaKey && !event.ctrlKey && !event.altKey) {
                const pageInput = document.getElementById("command-search-input") as HTMLInputElement | null;
                if (pageInput) return;
                event.preventDefault();
                setSearchOpen(true);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    function handleQuickSearch() {
        setMobileOpen(false);
        const input = document.getElementById("command-search-input") as HTMLInputElement | null;
        if (input) {
            input.scrollIntoView({ behavior: "smooth", block: "center" });
            setTimeout(() => input.focus(), 140);
            return;
        }
        setSearchOpen(true);
    }

    function isItemActive(prefixes: readonly string[]): boolean {
        return prefixes.some((prefix) => {
            if (prefix.startsWith("/#")) {
                return pathname === "/" && activeSection === prefix.slice(1);
            }
            return prefix === "/" ? pathname === "/" : pathname.startsWith(prefix);
        });
    }

    return (
        <header className="sticky top-0 z-50 border-b border-border bg-background/85 backdrop-blur-md">
            <div className="mx-auto flex h-14 max-w-container-max items-center justify-between gap-4 px-gutter">
                <div className="flex items-center gap-6">
                    <Link
                        href="/"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-2 text-foreground transition-opacity hover:opacity-80"
                    >
                        <KodeLaciLogo className="h-5 w-5 text-foreground" />
                        <span className="font-display text-[15px] font-bold tracking-tight">
                            KodeLaci
                        </span>
                    </Link>

                    <nav
                        aria-label="Navigasi utama"
                        className="hidden items-center gap-1 border-l border-border pl-4 md:flex"
                    >
                        {visibleNavItems.map((item) => {
                            const active = isItemActive(item.matchPrefixes);
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    prefetch={item.requiresAuth ? false : undefined}
                                    onClick={() => {
                                        if (item.href.startsWith("/#")) setActiveSection(item.href.slice(1));
                                    }}
                                    className={cn(
                                        "relative px-3 py-1.5 text-xs font-medium transition-colors",
                                        active
                                            ? "text-foreground"
                                            : "text-muted-foreground hover:text-foreground"
                                    )}
                                >
                                    {item.label}
                                    {active && (
                                        <motion.span
                                            layoutId="nav-active-underline"
                                            transition={{ type: "spring", stiffness: 420, damping: 34 }}
                                            className="absolute right-3 bottom-0 left-3 h-0.5 bg-primary"
                                        />
                                    )}
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                <div suppressHydrationWarning className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={handleQuickSearch}
                        className="inline-flex h-8 items-center gap-2 rounded-md border border-border bg-card/70 px-2.5 text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                        title="Fokus ke pencarian (/)"
                    >
                        <Search className="h-3.5 w-3.5" />
                    </button>

                    <ThemeToggle />

                    {isLoading ? (
                        <div className="h-8 w-20 animate-pulse rounded-md bg-muted" />
                    ) : isAuthenticated && user ? (
                        <div className="hidden items-center gap-2 border-l border-border pl-2.5 md:flex">
                            <Link
                                href="/dashboard"
                                prefetch={false}
                                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card/70 px-2.5 font-mono text-xs text-foreground transition-colors hover:border-foreground/30"
                            >
                                <span className="h-1.5 w-1.5 rounded-full bg-led-public" />
                                <span>@{user.username}</span>
                            </Link>
                            <Link
                                href="/snippets/new"
                                prefetch={false}
                                className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                            >
                                <Plus className="h-3.5 w-3.5" />
                                <span>Simpan</span>
                            </Link>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                aria-label="Keluar dari akun"
                                title="Keluar"
                                onClick={() => logout()}
                            >
                                <LogOut className="h-3.5 w-3.5" />
                            </Button>
                        </div>
                    ) : (
                        <div className="hidden items-center gap-2 border-l border-border pl-2.5 md:flex">
                            <Link
                                href="/login"
                                className="px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                            >
                                Masuk
                            </Link>
                            <Link
                                href="/register"
                                className="inline-flex h-8 items-center rounded-md bg-foreground px-3.5 text-xs font-semibold text-background transition-colors hover:bg-primary hover:text-primary-foreground"
                            >
                                Buat Laci
                            </Link>
                        </div>
                    )}

                    <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="md:hidden"
                        aria-expanded={mobileOpen}
                        aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
                        onClick={() => setMobileOpen((prev) => !prev)}
                    >
                        {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                    </Button>
                </div>
            </div>

            <AnimatePresence initial={false}>
                {mobileOpen && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="overflow-hidden border-t border-border bg-background md:hidden"
                    >
                        <div className="space-y-1 px-gutter py-3">
                            {visibleNavItems.map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    prefetch={item.requiresAuth ? false : undefined}
                                    onClick={() => {
                                        if (item.href.startsWith("/#")) setActiveSection(item.href.slice(1));
                                        setMobileOpen(false);
                                    }}
                                    className="block rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-accent"
                                >
                                    {item.label}
                                </Link>
                            ))}

                            <div className="mt-2 flex items-center gap-2 border-t border-border pt-3">
                                {isAuthenticated && user ? (
                                    <>
                                        <Link
                                            href="/dashboard"
                                            onClick={() => setMobileOpen(false)}
                                            className="flex-1 rounded-md border border-border px-3 py-2 text-center font-mono text-xs text-foreground"
                                        >
                                            @{user.username}
                                        </Link>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            onClick={() => {
                                                setMobileOpen(false);
                                                logout();
                                            }}
                                        >
                                            Keluar
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <Link
                                            href="/login"
                                            onClick={() => setMobileOpen(false)}
                                            className="flex-1 rounded-md border border-border px-3 py-2 text-center text-xs font-medium text-foreground"
                                        >
                                            Masuk
                                        </Link>
                                        <Link
                                            href="/register"
                                            onClick={() => setMobileOpen(false)}
                                            className="flex-1 rounded-md bg-foreground px-3 py-2 text-center text-xs font-semibold text-background"
                                        >
                                            Buat Laci
                                        </Link>
                                    </>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
            <CommandSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
        </header>
    );
}
