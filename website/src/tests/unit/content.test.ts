// @vitest-environment node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getDoc, loadContent, resolveHref } from "@/lib/content";

// Runs against the real notes in the repo root (process.cwd()/..).
const content = loadContent();
const isImage = (f: string) => /\.(svg|png|jpe?g|webp|gif)$/i.test(f);

function pagesShowing(rel: string, c = content) {
    const url = "/content/" + rel.split("/").map(encodeURIComponent).join("/");
    return c.docs.filter(
        (d) =>
            d.images.some((i) => i.src === url) ||
            [
                ...d.body.matchAll(
                    /!\[[^\]]*\]\(([^)\s]+)|<img[^>]*src=["']([^"']+)/g,
                ),
            ].some((m) => resolveHref(d, m[1] ?? m[2], c.root) === url),
    );
}

describe("content loader (real notes)", () => {
    it("finds categories and docs", () => {
        expect(content.categories.length).toBeGreaterThan(0);
        expect(content.docs.length).toBeGreaterThan(content.categories.length);
    });

    it("has unique, URL-safe slugs and a title on every doc", () => {
        const slugs = content.docs.map((d) => d.slug);
        expect(new Set(slugs).size).toBe(slugs.length);
        for (const d of content.docs) {
            expect(d.slug).toMatch(
                /^[a-z0-9]+(-[a-z0-9]+)*(\/[a-z0-9]+(-[a-z0-9]+)*)*$/,
            );
            expect(d.title.trim()).not.toBe("");
        }
    });

    it("maps a README to its folder URL and returns undefined for a missing doc", () => {
        const readme = content.docs.find(
            (d) => d.source === "06-prototypes/README.md",
        );
        expect(readme?.url).toBe("/docs/prototypes");
        expect(getDoc("prototypes")).toBe(readme);
        expect(getDoc("does/not/exist")).toBeUndefined();
    });

    it("never titles a doc 'Concept'", () => {
        expect(content.docs.filter((d) => /^concept$/i.test(d.title))).toEqual(
            [],
        );
    });

    it("shows every repo image on at least one page", () => {
        const missing = content.assets
            .filter(isImage)
            .filter((img) => pagesShowing(img).length === 0);
        expect(missing).toEqual([]);
    });

    it("never serves files from website/, .git or .claude", () => {
        expect(
            content.assets.filter(
                (a) =>
                    /^(website|\.git|\.claude)\//.test(a) ||
                    a.includes("/.git/"),
            ),
        ).toEqual([]);
    });

    it("renders links to missing notes as plain text", () => {
        const d = content.docs[0];
        expect(resolveHref(d, "./no-such-note.md")).toBeNull();
        expect(resolveHref(d, "https://example.com")).toBe(
            "https://example.com",
        );
    });
});

describe("content loader (fixture)", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "notes-"));
    const write = (rel: string, body: string) => {
        fs.mkdirSync(path.join(root, path.dirname(rel)), { recursive: true });
        fs.writeFileSync(path.join(root, rel), body);
    };
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"/>';
    write("README.md", "# Repo\n\nRoot readme paragraph that is long enough.");
    write(
        "01_Intro/README.md",
        "# A very long title that is definitely longer than sixty characters total\n\nBody.",
    );
    write("01_Intro/validation-vs-sanitization-vs-escaping.md", "");
    write("01_Intro/validation.svg", svg);
    write("01_Intro/orphan.svg", svg);
    write("01_Intro/diagrams/flow.svg", svg);
    write("02_Web_API/xss/concept.md", "Text with [missing](./nope.md) link.");
    const c = loadContent(root);

    it("gives an image-only folder its own page", () => {
        const page = c.docs.find((d) => d.slug === "intro/diagrams");
        expect(page?.title).toBe("Diagrams");
        expect(page?.images.map((i) => i.src)).toEqual([
            "/content/01_Intro/diagrams/flow.svg",
        ]);
    });

    it("places name-matched and orphan images, and every image somewhere", () => {
        const named = c.docs.find((d) => d.source.endsWith("escaping.md"));
        expect(named?.images.map((i) => i.src)).toContain(
            "/content/01_Intro/validation.svg",
        );
        expect(named?.empty).toBe(false);
        expect(
            c.docs.find((d) => d.slug === "intro")?.images.map((i) => i.src),
        ).toContain("/content/01_Intro/orphan.svg");
        for (const img of c.assets.filter(isImage))
            expect(pagesShowing(img, c).length).toBeGreaterThan(0);
    });

    it("titles README/concept by folder, upper-cases acronyms, and adds the root Overview", () => {
        expect(c.docs.find((d) => d.slug === "intro")?.title).toBe("Intro");
        expect(
            c.docs.find((d) => d.source === "02_Web_API/xss/concept.md")?.title,
        ).toBe("XSS");
        expect(c.categories.map((x) => x.title)).toEqual(["Intro", "Web API"]);
        expect(c.docs[0]).toMatchObject({
            slug: "intro/overview",
            title: "Overview",
        });
    });
});
