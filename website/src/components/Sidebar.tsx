"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";
import type { NavCategory } from "@/lib/nav";

export default function Sidebar({
    nav,
    pathname,
    onNavigate,
}: {
    nav: NavCategory[];
    pathname: string;
    onNavigate?: () => void;
}) {
    // Only user toggles are stored; untouched categories follow the current page.
    const [toggled, setToggled] = useState<Record<string, boolean>>({});

    return (
        <nav className="flex-1 overflow-y-auto py-2 text-sm">
            {nav.map((cat) => {
                const isActive = cat.items.some((i) => i.url === pathname);
                const open = toggled[cat.slug] ?? isActive;
                return (
                    <div
                        key={cat.slug}
                        className="border-b border-zinc-200 dark:border-zinc-800"
                    >
                        <button
                            type="button"
                            aria-expanded={open}
                            onClick={() =>
                                setToggled((t) => ({ ...t, [cat.slug]: !open }))
                            }
                            className="flex w-full items-center justify-between px-4 py-2.5 text-left font-semibold hover:bg-zinc-100 dark:hover:bg-zinc-800/60"
                        >
                            {cat.title}
                            <ChevronRight
                                className={`size-4 shrink-0 text-zinc-400 transition-transform duration-300 ${open ? "rotate-90" : ""}`}
                            />
                        </button>
                        <div
                            className={`grid transition-[grid-template-rows,opacity] duration-300 ${
                                open
                                    ? "grid-rows-[1fr] opacity-100"
                                    : "grid-rows-[0fr] opacity-0"
                            }`}
                            inert={!open}
                        >
                            <div className="overflow-hidden">
                                <ul className="pb-2">
                                    {cat.items.map((item, i) => {
                                        const heading =
                                            item.group &&
                                            item.group !==
                                                cat.items[i - 1]?.group
                                                ? item.group
                                                : null;
                                        const active = item.url === pathname;
                                        return (
                                            <li key={item.slug}>
                                                {heading && (
                                                    <p className="px-6 pt-3 pb-1 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">
                                                        {heading}
                                                    </p>
                                                )}
                                                <Link
                                                    href={item.url}
                                                    onClick={onNavigate}
                                                    aria-current={
                                                        active
                                                            ? "page"
                                                            : undefined
                                                    }
                                                    className={`block py-1.5 pr-4 ${item.group ? "pl-8" : "pl-6"} ${
                                                        active
                                                            ? "bg-zinc-200/70 font-medium text-zinc-900 dark:bg-zinc-800 dark:text-white"
                                                            : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                                                    }`}
                                                >
                                                    {item.title}
                                                </Link>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                        </div>
                    </div>
                );
            })}
        </nav>
    );
}
