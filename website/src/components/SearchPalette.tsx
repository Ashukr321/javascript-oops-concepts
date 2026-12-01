"use client";

import { Command } from "cmdk";
import { useRouter } from "next/navigation";
import { FileText } from "lucide-react";
import type { NavCategory } from "@/lib/nav";

// Every typed word must appear somewhere (cmdk's default fuzzy match is too loose).
function filter(value: string, search: string, keywords?: string[]) {
    const hay = `${value} ${keywords?.join(" ") ?? ""}`.toLowerCase();
    return search
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
        .every((w) => hay.includes(w))
        ? 1
        : 0;
}

export default function SearchPalette({
    nav,
    open,
    onOpenChange,
}: {
    nav: NavCategory[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const router = useRouter();

    return (
        <Command.Dialog
            open={open}
            onOpenChange={onOpenChange}
            label="Search topics"
            filter={filter}
            overlayClassName="fixed inset-0 z-50 bg-black/60"
            contentClassName="fixed top-[12vh] left-1/2 z-50 w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
        >
            <Command.Input
                placeholder="Search topics..."
                className="w-full border-b border-zinc-200 bg-transparent px-4 py-3 text-sm outline-none placeholder:text-zinc-400 dark:border-zinc-800"
            />
            <Command.List className="max-h-[60vh] overflow-y-auto p-2">
                <Command.Empty className="py-6 text-center text-sm text-zinc-500">
                    No topics found.
                </Command.Empty>
                {nav.map((cat) => (
                    <Command.Group
                        key={cat.slug}
                        heading={cat.title}
                        className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-zinc-500"
                    >
                        {cat.items.map((item) => (
                            <Command.Item
                                key={item.slug}
                                value={item.slug}
                                keywords={[
                                    item.title,
                                    item.group ?? "",
                                    cat.title,
                                ]}
                                onSelect={() => {
                                    onOpenChange(false);
                                    router.push(item.url);
                                }}
                                className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-sm"
                            >
                                <FileText className="size-4 shrink-0 text-zinc-400" />
                                <span className="truncate">{item.title}</span>
                                {item.group && (
                                    <span className="ml-auto shrink-0 text-xs text-zinc-500">
                                        {item.group}
                                    </span>
                                )}
                            </Command.Item>
                        ))}
                    </Command.Group>
                ))}
            </Command.List>
        </Command.Dialog>
    );
}
