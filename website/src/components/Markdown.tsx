import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeHighlight from "rehype-highlight";
import Link from "next/link";
import { resolveHref, type Doc } from "@/lib/content";
import CodeBlock from "./CodeBlock";

/* Server component: rewrites note-relative links/images to site URLs.
   rehype-raw is fine here because the markdown is the repo's own notes. */
export default function Markdown({ doc }: { doc: Doc }) {
    return (
        <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            // Highlighting runs at build time; only the copy button ships JS.
            rehypePlugins={[rehypeRaw, [rehypeHighlight, { detect: true }]]}
            components={{
                pre({ node, children }) {
                    const code = node?.children[0];
                    const cls =
                        code && "properties" in code
                            ? String(code.properties.className ?? "")
                            : "";
                    const lang = cls.match(/language-([\w-]+)/)?.[1];
                    return <CodeBlock lang={lang}>{children}</CodeBlock>;
                },
                a({ href = "", children, title }) {
                    const url = resolveHref(doc, href);
                    if (url === null) return <span>{children}</span>;
                    if (/^[a-z]+:/i.test(url))
                        return (
                            <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={title}
                            >
                                {children}
                            </a>
                        );
                    if (url.startsWith("/content/") || url.startsWith("#"))
                        return (
                            <a href={url} title={title}>
                                {children}
                            </a>
                        );
                    return <Link href={url}>{children}</Link>;
                },
                img({ src, alt, title, width, height }) {
                    const url =
                        typeof src === "string" ? resolveHref(doc, src) : null;
                    if (!url) return null;
                    return (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                            src={url}
                            alt={alt ?? ""}
                            title={title}
                            width={width}
                            height={height}
                            loading="lazy"
                        />
                    );
                },
                table({ children }) {
                    return (
                        <div className="overflow-x-auto">
                            <table>{children}</table>
                        </div>
                    );
                },
            }}
        >
            {doc.body}
        </ReactMarkdown>
    );
}
