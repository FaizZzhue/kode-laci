import type { DrawerNavItem, NavLinkItem } from "@/types";

export const DRAWER_TABS: readonly DrawerNavItem[] = [
    {
        label: "Semua Laci",
        value: "all",
        href: "/dashboard",
    },
    {
        label: "Publik (/s/)",
        value: "public",
        href: "/dashboard?visibility=public",
    },
    {
        label: "Draft Private",
        value: "private",
        href: "/dashboard?visibility=private",
    },
] as const;

export const PRIMARY_NAV_ITEMS: readonly NavLinkItem[] = [
    {
        label: "Jelajah",
        href: "/#explore",
        matchPrefixes: ["/", "/s/"],
    },
    {
        label: "Laci Saya",
        href: "/dashboard",
        matchPrefixes: ["/dashboard"],
        requiresAuth: true,
    },
    {
        label: "Tulis Kode",
        href: "/snippets/new",
        matchPrefixes: ["/snippets"],
        requiresAuth: true,
    },
] as const;
