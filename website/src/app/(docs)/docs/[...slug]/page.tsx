import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import Markdown from "@/components/Markdown";
import { getDoc, loadContent } from "@/lib/content";
import { site } from "@/lib/site";

export const dynamicParams = false;

export function generateStaticParams() {
    return loadContent().docs.map((d) => ({ slug: d.slug.split("/") }));
}

type Props = { params: Promise<{ slug: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const doc = getDoc((await params).slug.join("/"));
    if (!doc) return {};
    const title = `${doc.title} — ${doc.categoryTitle}`;
    return {
        title,
        description: doc.description,
        alternates: { canonical: doc.url },
        openGraph: {
            type: "article",
            title,
            description: doc.description,
            url: doc.url,
            siteName: site.name,
        },
        twitter: { card: "summary", title, description: doc.description },
    };
}

const crumb = "hover:text-zinc-900 dark:hover:text-zinc-100";
const card =
    "rounded-lg border border-zinc-200 p-4 hover:border-zinc-400 dark:border-zinc-800 dark:hover:border-zinc-600";

export default async function DocPage({ params }: Props) {
    const doc = getDoc((await params).slug.join("/"));
    if (!doc) notFound();
    const docs = loadContent().docs;
    const i = docs.indexOf(doc);
    const prev = docs[i - 1];
    const next = docs[i + 1];
    const categoryHome = docs.find((d) => d.category === doc.category)!;

    return (
        <article className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
            <nav
                aria-label="Breadcrumb"
                className="mb-4 flex flex-wrap items-center gap-1 text-sm text-zinc-500"
            >
                <Link href="/" className={crumb}>
                    {site.name}
                </Link>
                <ChevronRight className="size-3.5" />
                <Link href={categoryHome.url} className={crumb}>
                    {doc.categoryTitle}
                </Link>
                {doc.group && (
                    <>
                        <ChevronRight className="size-3.5" />
                        <span>{doc.group}</span>
                    </>
                )}
                <ChevronRight className="size-3.5" />
                <span className="text-zinc-900 dark:text-zinc-100">
                    {doc.title}
                </span>
            </nav>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                {doc.title}
            </h1>

            <div className="prose prose-zinc dark:prose-invert prose-headings:scroll-mt-20 prose-img:rounded-lg mt-6 max-w-none">
                {doc.empty ? (
                    <p className="text-zinc-500 italic">
                        This topic is still being written.
                    </p>
                ) : (
                    <Markdown doc={doc} />
                )}

                {doc.images.map((img) => (
                    <figure key={img.src}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={img.src}
                            alt={img.alt}
                            loading="lazy"
                            className="mx-auto"
                        />
                        <figcaption className="text-center">
                            {img.alt}
                        </figcaption>
                    </figure>
                ))}

                {doc.visualizations.map((src) => (
                    <figure key={src} className="not-prose my-8">
                        <iframe
                            src={src}
                            sandbox="allow-scripts"
                            title={`${doc.title} visualization`}
                            className="h-[70vh] w-full rounded-lg border border-zinc-200 bg-white dark:border-zinc-800"
                        />
                        <a
                            href={src}
                            target="_blank"
                            rel="noopener"
                            className="text-accent mt-2 inline-flex items-center gap-1 text-sm hover:underline"
                        >
                            Open full screen{" "}
                            <ExternalLink className="size-3.5" />
                        </a>
                    </figure>
                ))}
            </div>

            <nav
                aria-label="Pagination"
                className="mt-12 grid gap-4 border-t border-zinc-200 pt-6 sm:grid-cols-2 dark:border-zinc-800"
            >
                {prev ? (
                    <Link href={prev.url} className={card}>
                        <span className="flex items-center gap-1 text-xs text-zinc-500">
                            <ChevronLeft className="size-3.5" /> Previous
                        </span>
                        <span className="mt-1 block font-medium">
                            {prev.title}
                        </span>
                    </Link>
                ) : (
                    <span />
                )}
                {next && (
                    <Link href={next.url} className={`${card} text-right`}>
                        <span className="flex items-center justify-end gap-1 text-xs text-zinc-500">
                            Next <ChevronRight className="size-3.5" />
                        </span>
                        <span className="mt-1 block font-medium">
                            {next.title}
                        </span>
                    </Link>
                )}
            </nav>
        </article>
    );
}
