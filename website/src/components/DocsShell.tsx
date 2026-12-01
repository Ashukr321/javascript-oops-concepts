"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Braces, PanelLeft, Search, X } from "lucide-react";
import type { NavCategory } from "@/lib/nav";
import { site } from "@/lib/site";
import Sidebar from "./Sidebar";
import SearchPalette from "./SearchPalette";
import ThemeToggle from "./ThemeToggle";

const noop = () => () => {};
const modKey = () =>
    /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl";

const isTyping = (t: EventTarget | null) =>
    t instanceof HTMLElement &&
    (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

export default function DocsShell({
    nav,
    children,
}: {
    nav: NavCategory[];
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const [desktopOpen, setDesktopOpen] = useState(true);
    // The drawer remembers the page it was opened on, so navigating closes it without an effect.
    const [drawerPath, setDrawerPath] = useState<string | null>(null);
    const drawerOpen = drawerPath === pathname;
    const [searchOpen, setSearchOpen] = useState(false);
    const mod = useSyncExternalStore(noop, modKey, () => "Ctrl");

    const toggleSidebar = useCallback(() => {
        if (window.matchMedia("(min-width: 1024px)").matches)
            setDesktopOpen((o) => !o);
        else setDrawerPath((p) => (p === pathname ? null : pathname));
    }, [pathname]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            const mod = e.ctrlKey || e.metaKey;
            if (mod && e.code === "KeyK") {
                e.preventDefault();
                setSearchOpen(true);
            } else if (mod && e.code === "KeyB") {
                e.preventDefault();
                toggleSidebar();
            } else if (
                e.code === "Slash" &&
                !mod &&
                !e.altKey &&
                !isTyping(e.target)
            ) {
                e.preventDefault();
                if (e.shiftKey) toggleSidebar();
                else setSearchOpen(true);
            } else if (e.key === "Escape") {
                setDrawerPath(null);
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [toggleSidebar]);

    const closeDrawer = () => setDrawerPath(null);

    const brand = (
        <Link
            href="/"
            className="flex items-center gap-2 text-sm font-semibold"
            onClick={closeDrawer}
        >
            <Braces className="text-accent size-4" aria-hidden />
            {site.name}
        </Link>
    );

    return (
        <div className="flex min-h-screen">
            {/* Desktop sidebar: width animates, inner wrapper keeps its width so nothing reflows. */}
            <aside
                aria-label="Topics"
                className={`sticky top-0 hidden h-screen shrink-0 overflow-hidden bg-zinc-50 transition-[width,visibility] duration-300 lg:block dark:bg-zinc-900 ${
                    desktopOpen ? "visible w-64" : "invisible w-0"
                }`}
            >
                <div className="flex h-full w-64 flex-col border-r border-zinc-200 dark:border-zinc-800">
                    <div className="flex h-14 shrink-0 items-center border-b border-zinc-200 px-4 dark:border-zinc-800">
                        {brand}
                    </div>
                    <Sidebar nav={nav} pathname={pathname} />
                </div>
            </aside>

            {/* Mobile drawer */}
            <div
                className={`fixed inset-0 z-40 lg:hidden ${drawerOpen ? "" : "pointer-events-none"}`}
                inert={!drawerOpen}
            >
                <div
                    className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${drawerOpen ? "opacity-100" : "opacity-0"}`}
                    onClick={closeDrawer}
                    aria-hidden
                />
                <aside
                    aria-label="Topics"
                    className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-zinc-50 shadow-xl transition-transform duration-300 dark:bg-zinc-900 ${
                        drawerOpen ? "translate-x-0" : "-translate-x-full"
                    }`}
                >
                    <div className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 px-4 dark:border-zinc-800">
                        {brand}
                        <button
                            type="button"
                            onClick={closeDrawer}
                            aria-label="Close menu"
                            className="rounded-md p-1.5 hover:bg-zinc-200 dark:hover:bg-zinc-800"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                    <Sidebar
                        nav={nav}
                        pathname={pathname}
                        onNavigate={closeDrawer}
                    />
                </aside>
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-zinc-200 bg-white/80 px-4 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
                    <button
                        type="button"
                        onClick={toggleSidebar}
                        aria-label="Toggle sidebar"
                        title={`Toggle sidebar (${mod}+B)`}
                        className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                    >
                        <PanelLeft className="size-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setSearchOpen(true)}
                        className="flex w-full max-w-xs min-w-0 items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-sm text-zinc-500 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-700"
                    >
                        <Search className="size-4 shrink-0" />
                        <span className="truncate">Search topics...</span>
                        <kbd className="ml-auto hidden shrink-0 rounded border border-zinc-300 px-1.5 font-mono text-[10px] sm:inline dark:border-zinc-700">
                            {mod} K
                        </kbd>
                    </button>
                    <div className="ml-auto">
                        <ThemeToggle />
                    </div>
                </header>
                <main className="min-w-0 flex-1">{children}</main>
            </div>

            <SearchPalette
                nav={nav}
                open={searchOpen}
                onOpenChange={setSearchOpen}
            />
        </div>
    );
}
