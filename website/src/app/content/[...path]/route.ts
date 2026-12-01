import path from "node:path";
import { loadContent, readAsset } from "@/lib/content";

// Only files listed here are servable; anything else (website/, .git, ../) is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
    return loadContent().assets.map((rel) => ({ path: rel.split("/") }));
}

const TYPES: Record<string, string> = {
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".html": "text/html; charset=utf-8",
};

export async function GET(
    _req: Request,
    { params }: { params: Promise<{ path: string[] }> },
) {
    const rel = (await params).path.map(decodeURIComponent).join("/");
    if (!loadContent().assets.includes(rel))
        return new Response("Not found", { status: 404 });
    return new Response(new Uint8Array(readAsset(rel)), {
        headers: {
            "Content-Type":
                TYPES[path.extname(rel).toLowerCase()] ??
                "application/octet-stream",
        },
    });
}
