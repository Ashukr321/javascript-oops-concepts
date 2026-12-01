"use client";

import Link from "next/link";

export default function ErrorPage({
    reset,
}: {
    error: Error;
    reset: () => void;
}) {
    return (
        <main className="flex min-h-screen items-center justify-center px-4">
            <div className="max-w-md text-center">
                <p className="font-mono text-sm text-red-500">Error</p>
                <h1 className="mt-2 text-2xl font-bold">
                    Something went wrong
                </h1>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                    Try again, or go back to the home page.
                </p>
                <div className="mt-6 flex justify-center gap-3">
                    <button
                        type="button"
                        onClick={reset}
                        className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                    >
                        Try again
                    </button>
                    <Link
                        href="/"
                        className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                    >
                        Go home
                    </Link>
                </div>
            </div>
        </main>
    );
}
