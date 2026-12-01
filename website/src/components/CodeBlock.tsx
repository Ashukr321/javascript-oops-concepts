"use client";

import { useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

export default function CodeBlock({
    lang,
    children,
}: {
    lang?: string;
    children: React.ReactNode;
}) {
    const ref = useRef<HTMLPreElement>(null);
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(ref.current?.innerText ?? "");
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // Clipboard can be blocked (insecure origin / permissions); the code stays selectable.
        }
    };

    return (
        <div className="not-prose group relative my-6 overflow-hidden rounded-lg border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-1.5 text-xs text-zinc-500 dark:border-zinc-800">
                <span className="font-mono">{lang ?? "code"}</span>
                <button
                    type="button"
                    onClick={copy}
                    aria-label={copied ? "Copied" : "Copy code"}
                    className="flex items-center gap-1 rounded px-2 py-1 hover:bg-zinc-200 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                >
                    {copied ? (
                        <Check className="size-3.5 text-green-500" />
                    ) : (
                        <Copy className="size-3.5" />
                    )}
                    {copied ? "Copied" : "Copy"}
                </button>
            </div>
            <pre
                ref={ref}
                className="overflow-x-auto p-4 font-mono text-sm leading-relaxed"
            >
                {children}
            </pre>
        </div>
    );
}
