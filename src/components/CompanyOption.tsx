import { readableName } from "@/lib/company/name";
import { pageTicker } from "@/lib/company/search";
import type { CompanyListing } from "@/lib/company/source";
import { cn } from "@/lib/utils";

/**
 * One match in the listbox of a company search: the ticker in mono, or the CIK
 * for a company without a ticker, then the name in title case. The field of the combobox
 * keeps the focus and drives the options with its keys.
 */
export function CompanyOption({
	id,
	listing,
	active,
	onHover,
	onOpen,
}: {
	id: string;
	listing: CompanyListing;
	active: boolean;
	onHover: () => void;
	onOpen: () => void;
}) {
	const ticker = pageTicker(listing);
	return (
		// The listbox pattern keeps focus in the field. The field's keys drive the
		// options, so an option takes focus only from a script and has no key
		// handler of its own.
		// biome-ignore lint/a11y/useKeyWithClickEvents: the combobox field handles the keys.
		<div
			id={id}
			role="option"
			tabIndex={-1}
			aria-selected={active}
			className={cn(
				"flex cursor-pointer items-baseline gap-3 rounded-md px-2 py-2",
				active && "bg-accent text-accent-foreground",
			)}
			// Keeps focus in the field, so its blur does not close the panel before the click.
			onMouseDown={(event) => event.preventDefault()}
			onMouseMove={onHover}
			onClick={onOpen}
		>
			<span className="w-24 shrink-0 font-monospace text-sm">
				{ticker ?? (
					<span className="text-muted-foreground">CIK {listing.cik}</span>
				)}
			</span>
			<span className="truncate">{readableName(listing.name)}</span>
		</div>
	);
}

/** The id of the option at `index` of the listbox `listId`. */
export function optionId(listId: string, index: number): string {
	return `${listId}-option-${index}`;
}
