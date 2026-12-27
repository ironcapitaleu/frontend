import { cn } from "@/lib/utils";

/** Returns the classes of a link in a tab strip. The active link has an underline. */
export function tabLinkClass(active: boolean): string {
	return cn(
		"flex h-12 items-center whitespace-nowrap px-3 text-lg outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:px-4",
		active
			? "font-medium text-foreground shadow-[inset_0_-2px_0_var(--color-foreground)]"
			: "text-muted-foreground hover:text-foreground",
	);
}
