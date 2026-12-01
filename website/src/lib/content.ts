import fs from "node:fs";
import path from "node:path";

/* Reads the markdown notes that live next to `website/` at build time.
   Every fs/path call on the content root carries `turbopackIgnore` so Turbopack
   doesn't trace the whole repo; all pages are prerendered, so nothing here runs
   at request time. */

export type DocImage = { src: string; alt: string };

export type Doc = {
    slug: string;
    url: string;
    title: string;
    description: string;
    body: string;
    empty: boolean;
    category: string;
    categoryTitle: string;
    group?: string;
    /** repo-relative path of the .md (or folder, for image-only pages) */
    source: string;
    /** repo-relative folder the markdown's relative links resolve from */
    dir: string;
    /** images not linked from the body that belong on this page */
    images: DocImage[];
    /** /content URLs of HTML visualizations */
    visualizations: string[];
};

export type Category = { slug: string; title: string; docs: Doc[] };

export type Content = {
    root: string;
    categories: Category[];
    docs: Doc[];
    /** repo-relative paths servable under /content */
    assets: string[];
};

const IMAGE_EXT = /\.(svg|png|jpe?g|webp|gif)$/i;
const ASSET_EXT = /\.(svg|png|jpe?g|webp|gif|html)$/i;
const SKIP_DIRS = new Set(["website", "node_modules", ".git", ".claude"]);

/** Repo files that are deliberately not published, with the reason. */
export const IGNORED_IMAGES: Record<string, string> = {};
export const IGNORED_FILES: Record<string, string> = {
    "01-objects/index.html":
        "blank page that only loads index.js for the browser console, not a visualization",
};

const ACRONYMS = [
    "oop",
    "oops",
    "js",
    "api",
    "xss",
    "csrf",
    "cors",
    "url",
    "http",
    "ui",
    "es6",
    "html",
    "css",
    "json",
    "iife",
    "dom",
];

export function contentRoot() {
    return (
        process.env.CONTENT_DIR ??
        path.join(/*turbopackIgnore: true*/ process.cwd(), "..")
    );
}

export function slugify(s: string) {
    return s
        .toLowerCase()
        .replace(/\.md$/, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

const stripPrefix = (name: string) => name.replace(/^\d+[-_ ]+/, "");

export function prettify(name: string) {
    return stripPrefix(name.replace(/\.md$/i, ""))
        .split(/[-_ ]+/)
        .filter(Boolean)
        .map((w) =>
            ACRONYMS.includes(w.toLowerCase())
                ? w.toUpperCase()
                : w[0].toUpperCase() + w.slice(1),
        )
        .join(" ");
}

const assetUrl = (rel: string) =>
    "/content/" + rel.split("/").map(encodeURIComponent).join("/");

function listDir(abs: string) {
    return fs
        .readdirSync(/*turbopackIgnore: true*/ abs, { withFileTypes: true })
        .filter((e) => !e.name.startsWith(".") && !SKIP_DIRS.has(e.name))
        .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
}

function walkFiles(root: string, rel = ""): string[] {
    return listDir(path.join(/*turbopackIgnore: true*/ root, rel)).flatMap(
        (e) => {
            const child = rel ? `${rel}/${e.name}` : e.name;
            return e.isDirectory() ? walkFiles(root, child) : [child];
        },
    );
}

const stripCode = (md: string) =>
    md.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]*`/g, "");

function cleanTitle(t: string) {
    return t
        .replace(/[*_`]/g, "")
        .replace(/^[^\p{L}\p{N}]+/u, "")
        .trim();
}

function describe(body: string) {
    for (const block of stripCode(body).split(/\n\s*\n/)) {
        const text = block.trim();
        if (!text || /^(#|\||[-*+] |\d+\. |>|!\[|<|---|\*\*\*)/.test(text))
            continue;
        const plain = text
            .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
            .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
            .replace(/[*_`]/g, "")
            .replace(/\s+/g, " ")
            .trim();
        if (plain.length < 20) continue;
        if (plain.length <= 160) return plain;
        return plain.slice(0, 157).replace(/\s+\S*$/, "") + "…";
    }
    return "";
}

/** Resolves a markdown href/src from a doc folder to a repo-relative path inside root, or null. */
function resolveRel(dir: string, href: string) {
    if (/^([a-z]+:|\/|#)/i.test(href)) return null;
    let decoded: string;
    try {
        decoded = decodeURIComponent(href.split(/[?#]/)[0]);
    } catch {
        return null;
    }
    const rel = path.posix.normalize(path.posix.join(dir || ".", decoded));
    if (rel.startsWith("..") || rel === ".") return null;
    return rel.replace(/\/$/, "");
}

function imageRefs(body: string) {
    const code = stripCode(body);
    const md = [
        ...code.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g),
    ].map((m) => m[1]);
    const html = [...code.matchAll(/<img[^>]*\ssrc=["']([^"']+)["']/gi)].map(
        (m) => m[1],
    );
    return [...md, ...html];
}

const words = (s: string) =>
    s
        .toLowerCase()
        .replace(/\.[a-z0-9]+$/, "")
        .split(/[^a-z0-9]+/)
        .filter(Boolean);

const cache = new Map<string, Content>();

export function loadContent(root = contentRoot()): Content {
    const hit = cache.get(root);
    if (hit) return hit;

    const files = walkFiles(root);
    const fileSet = new Set(files);
    const images = files.filter(
        (f) => IMAGE_EXT.test(f) && !(f in IGNORED_IMAGES),
    );
    const htmls = files.filter(
        (f) => /\.html$/i.test(f) && !(f in IGNORED_FILES),
    );

    const categoryDirs = listDir(root).filter(
        (e) => e.isDirectory() && /^\d+[-_ ]/.test(e.name),
    );
    const categories: Category[] = [];

    const makeDoc = (
        source: string,
        cat: Category,
        group: string | undefined,
        folderTitle: string,
        slug: string,
    ): Doc => {
        const isFolderPage = !source.endsWith(".md");
        const raw = isFolderPage
            ? ""
            : fs
                  .readFileSync(
                      /*turbopackIgnore: true*/ path.join(root, source),
                      "utf8",
                  )
                  .replace(/\r\n/g, "\n");
        const base = path.posix.basename(source).toLowerCase();
        let body = raw;
        let title = "";
        const h1 = raw.match(/^\s*# (.+)$/m);
        if (h1 && raw.slice(0, h1.index).trim() === "") {
            const t = cleanTitle(h1[1]);
            if (t && t.length <= 60) {
                title = t;
                body = raw.slice((h1.index ?? 0) + h1[0].length);
            }
        }
        if (!title) {
            if (isFolderPage || base === "readme.md" || base === "concept.md")
                title = folderTitle;
            else if (base === "index.md") title = `${folderTitle} Outline`;
            else title = prettify(base);
        }
        body = body.trim();
        return {
            slug,
            url: `/docs/${slug}`,
            title,
            description: describe(body) || `${title} — ${cat.title} notes.`,
            body,
            empty: body === "",
            category: cat.slug,
            categoryTitle: cat.title,
            group,
            source,
            dir: isFolderPage
                ? source
                : path.posix.dirname(source).replace(/^\.$/, ""),
            images: [],
            visualizations: [],
        };
    };

    for (const entry of categoryDirs) {
        const cat: Category = {
            slug: slugify(stripPrefix(entry.name)),
            title: prettify(entry.name),
            docs: [],
        };
        categories.push(cat);

        const walk = (
            relDir: string,
            slugBase: string,
            group: string | undefined,
            folderTitle: string,
        ) => {
            const entries = listDir(
                path.join(/*turbopackIgnore: true*/ root, relDir),
            );
            const mds = entries.filter(
                (e) => e.isFile() && /\.md$/i.test(e.name),
            );
            mds.sort(
                (a, b) =>
                    Number(/^readme\.md$/i.test(b.name)) -
                    Number(/^readme\.md$/i.test(a.name)),
            );
            for (const md of mds) {
                const isReadme = /^readme\.md$/i.test(md.name);
                const slug = isReadme
                    ? slugBase
                    : `${slugBase}/${slugify(md.name)}`;
                cat.docs.push(
                    makeDoc(
                        `${relDir}/${md.name}`,
                        cat,
                        group,
                        folderTitle,
                        slug,
                    ),
                );
            }
            // A folder with images but no notes still gets a page so its diagrams show.
            if (
                !mds.length &&
                images.some((f) => path.posix.dirname(f) === relDir)
            ) {
                cat.docs.push(
                    makeDoc(relDir, cat, group, folderTitle, slugBase),
                );
            }
            for (const sub of entries.filter((e) => e.isDirectory())) {
                const title = prettify(sub.name);
                walk(
                    `${relDir}/${sub.name}`,
                    `${slugBase}/${slugify(stripPrefix(sub.name))}`,
                    group ?? title,
                    title,
                );
            }
        };
        walk(entry.name, cat.slug, undefined, cat.title);
    }

    // Root-level notes: README becomes "Overview", other .md files follow it, in the first category.
    const first = categories[0];
    if (first) {
        const rootMds = files.filter(
            (f) => !f.includes("/") && /\.md$/i.test(f),
        );
        rootMds.sort(
            (a, b) =>
                Number(/^readme\.md$/i.test(b)) -
                Number(/^readme\.md$/i.test(a)),
        );
        const rootDocs = rootMds.map((f) => {
            const isReadme = /^readme\.md$/i.test(f);
            const doc = makeDoc(
                f,
                first,
                undefined,
                "Overview",
                `${first.slug}/${isReadme ? "overview" : slugify(f)}`,
            );
            if (isReadme) doc.title = "Overview";
            return doc;
        });
        first.docs.unshift(...rootDocs);
    }

    const docs = categories.flatMap((c) => c.docs);
    const bySource = new Map(docs.map((d) => [d.source, d]));

    // Images: linked ones render inline; name matches and orphans become figures.
    const linked = new Set<string>();
    for (const d of docs) {
        for (const ref of imageRefs(d.body)) {
            const rel = resolveRel(d.dir, ref);
            if (rel && fileSet.has(rel)) linked.add(rel);
        }
    }
    const attach = (d: Doc, img: string) => {
        if (d.images.some((i) => i.src === assetUrl(img))) return;
        d.images.push({
            src: assetUrl(img),
            alt: prettify(path.posix.basename(img).replace(IMAGE_EXT, "")),
        });
    };
    const placed = new Set(linked);
    for (const img of images) {
        const w = words(path.posix.basename(img));
        if (!w.length) continue;
        for (const d of docs) {
            if (!d.source.endsWith(".md")) continue;
            const dw = words(path.posix.basename(d.source));
            if (w.every((x) => dw.includes(x)) && !linkedFrom(d, img)) {
                attach(d, img);
                placed.add(img);
            }
        }
    }
    function linkedFrom(d: Doc, img: string) {
        return imageRefs(d.body).some((r) => resolveRel(d.dir, r) === img);
    }
    const nearestDoc = (dir: string): Doc | undefined => {
        for (let cur = dir; ; cur = path.posix.dirname(cur)) {
            const key = cur === "." ? "" : cur;
            const here = docs.filter((d) => d.dir === key);
            const pick =
                here.find((d) => /readme\.md$/i.test(d.source)) ??
                here.find((d) => !d.source.endsWith(".md")) ??
                here[0];
            if (pick) return pick;
            if (cur === "." || cur === "") return undefined;
        }
    };
    for (const img of images) {
        if (placed.has(img)) continue;
        const d = nearestDoc(path.posix.dirname(img));
        if (d) attach(d, img);
    }

    for (const h of htmls) {
        const readme = bySource.get(`${path.posix.dirname(h)}/README.md`);
        if (readme) readme.visualizations.push(assetUrl(h));
    }
    for (const d of docs)
        d.empty = d.body === "" && !d.images.length && !d.visualizations.length;

    const content: Content = {
        root,
        categories: categories.filter((c) => c.docs.length),
        docs,
        assets: files.filter(
            (f) =>
                ASSET_EXT.test(f) &&
                !(f in IGNORED_IMAGES) &&
                !(f in IGNORED_FILES),
        ),
    };
    cache.set(root, content);
    return content;
}

export function getDoc(slug: string, root?: string) {
    return loadContent(root).docs.find((d) => d.slug === slug);
}

/** Maps a markdown link/image in a doc to a site URL; null means "no such page, render as text". */
export function resolveHref(
    doc: Pick<Doc, "dir">,
    href: string,
    root?: string,
): string | null {
    if (/^([a-z]+:|\/\/|#)/i.test(href)) return href;
    const rel = resolveRel(doc.dir, href);
    if (!rel) return null;
    const hash = href.includes("#") ? href.slice(href.indexOf("#")) : "";
    const content = loadContent(root);
    const target =
        content.docs.find((d) => d.source === rel) ??
        content.docs.find(
            (d) =>
                d.source === `${rel}/README.md` ||
                (d.source === rel && !rel.endsWith(".md")),
        );
    if (target) return target.url + hash;
    if (content.assets.includes(rel)) return assetUrl(rel);
    return null;
}

export function readAsset(rel: string, root = contentRoot()) {
    return fs.readFileSync(/*turbopackIgnore: true*/ path.join(root, rel));
}
