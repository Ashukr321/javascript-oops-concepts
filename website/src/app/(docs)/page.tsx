import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { loadContent } from "@/lib/content";
import { site } from "@/lib/site";

export default function Home() {
    const { categories, docs } = loadContent();
    return (
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
            <span className="inline-block rounded-full border border-zinc-200 px-3 py-1 text-xs text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
                {docs.length} topics · {categories.length} categories
            </span>
            <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl">
                {site.name}
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">
                {site.description}
            </p>
            {docs[0] && (
                <Link
                    href={docs[0].url}
                    className="mt-8 inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                >
                    Start reading <ArrowRight className="size-4" />
                </Link>
            )}

            <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => (
                    <section
                        key={cat.slug}
                        className="rounded-xl border border-zinc-200 bg-zinc-50 p-5 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                        <h2 className="font-semibold">
                            <Link
                                href={cat.docs[0].url}
                                className="hover:text-accent"
                            >
                                {cat.title}
                            </Link>
                        </h2>
                        <ul className="mt-3 space-y-1.5 text-sm">
                            {cat.docs.map((d) => (
                                <li key={d.slug}>
                                    <Link
                                        href={d.url}
                                        className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                                    >
                                        {d.title}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </div>
        </div>
    );
}
