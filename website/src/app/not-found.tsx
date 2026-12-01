import Link from "next/link";

export default function NotFound() {
    return (
        <main className="flex min-h-screen items-center justify-center px-4">
            <div className="max-w-md text-center">
                <p className="text-accent font-mono text-sm">404</p>
                <h1 className="mt-2 text-2xl font-bold">Page not found</h1>
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                    That topic doesn&apos;t exist (yet). Try the search on the
                    home page.
                </p>
                <Link
                    href="/"
                    className="mt-6 inline-flex rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                >
                    Back to all topics
                </Link>
            </div>
        </main>
    );
}
