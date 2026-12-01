"use client";

import { Moon, Sun } from "lucide-react";

export default function ThemeToggle() {
    const toggle = () => {
        const dark = document.documentElement.classList.toggle("dark");
        try {
            localStorage.setItem("theme", dark ? "dark" : "light");
        } catch {}
    };
    // Icons switch via CSS so server and client render the same markup.
    return (
        <button
            type="button"
            onClick={toggle}
            aria-label="Toggle theme"
            className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
            <Sun className="hidden size-4 dark:block" />
            <Moon className="size-4 dark:hidden" />
        </button>
    );
}
