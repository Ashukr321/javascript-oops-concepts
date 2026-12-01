import { loadContent } from "./content";

export type NavItem = {
    slug: string;
    url: string;
    title: string;
    group?: string;
};
export type NavCategory = { slug: string; title: string; items: NavItem[] };

/** The slim, serialisable tree the client shell needs (no markdown bodies). */
export function getNav(): NavCategory[] {
    return loadContent().categories.map((c) => ({
        slug: c.slug,
        title: c.title,
        items: c.docs.map((d) => ({
            slug: d.slug,
            url: d.url,
            title: d.title,
            group: d.group,
        })),
    }));
}
