import { Fragment, type ReactNode } from "react";

import {
	bestHit,
	type CompanyMatch,
	type FieldScope,
	type MatchGroup,
	SCOPE_PREFIXES,
	scopeOf,
} from "@/lib/company/search";
import { cn } from "@/lib/utils";

/** The label above each group of the listbox. */
const GROUP_LABEL: Record<MatchGroup, string> = {
	identifier: "Identifiers",
	name: "Names",
};

/**
 * The listbox of a company search: the matches of `matchCompanies` in two
 * groups, "Identifiers" and then "Names". A group shows only when it holds a
 * match.
 *
 * The field of the combobox keeps the focus and drives the options with its
 * keys, so the list takes the active index from it. The option at index `i`
 * of `matches` has the id `optionId(listId, i)`. `matches` comes sorted by
 * group, as `matchCompanies` returns it, so the order on screen is the order
 * of the indexes.
 */
export function CompanyMatchList({
	listId,
	label,
	matches,
	activeIndex,
	hidden,
	onHover,
	onPick,
}: {
	readonly listId: string;
	readonly label: string;
	readonly matches: readonly CompanyMatch[];
	readonly activeIndex: number;
	readonly hidden: boolean;
	readonly onHover: (index: number) => void;
	readonly onPick: (match: CompanyMatch) => void;
}) {
	const groups = (["identifier", "name"] as const)
		.map((group) => ({
			group,
			entries: matches
				.map((match, index) => ({ match, index }))
				.filter(({ match }) => match.group === group),
		}))
		.filter(({ entries }) => entries.length > 0);
	return (
		<div
			id={listId}
			role="listbox"
			aria-label={label}
			hidden={hidden}
			className="flex flex-col p-1"
		>
			{groups.map(({ group, entries }) => (
				// A listbox groups its options with role="group". A fieldset groups
				// form controls and does not belong inside a listbox.
				// biome-ignore lint/a11y/useSemanticElements: an option group of a listbox.
				<div
					key={group}
					role="group"
					aria-labelledby={`${listId}-${group}`}
					className="flex flex-col [&+&]:mt-1 [&+&]:border-t [&+&]:border-border [&+&]:pt-1"
				>
					<div
						id={`${listId}-${group}`}
						role="presentation"
						className="px-3 pt-2 pb-1 text-xs text-muted-foreground"
					>
						{GROUP_LABEL[group]}
					</div>
					{entries.map(({ match, index }) => (
						<CompanyOption
							key={match.listing.cik}
							id={optionId(listId, index)}
							match={match}
							active={index === activeIndex}
							onHover={() => onHover(index)}
							onOpen={() => onPick(match)}
						/>
					))}
				</div>
			))}
		</div>
	);
}

/**
 * One match in the listbox of a company search. The ticker sits in a mono
 * column, or a dash for a company without one. The name follows. A
 * match on the CIK adds a second line with the CIK. The row is muted grey, and
 * the part the query matched is ink.
 */
export function CompanyOption({
	id,
	match,
	active,
	onHover,
	onOpen,
}: {
	readonly id: string;
	readonly match: CompanyMatch;
	readonly active: boolean;
	readonly onHover: () => void;
	readonly onOpen: () => void;
}) {
	const { listing, group, ticker, byCik, needle } = match;
	const tickerMatched = group === "identifier" && !byCik;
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
				"grid cursor-pointer grid-cols-[5rem_1fr] items-baseline gap-x-3 rounded-md px-3 py-2 text-sm text-muted-foreground",
				active && "bg-accent",
			)}
			// Keeps focus in the field, so its blur does not close the panel before the click.
			onMouseDown={(event) => event.preventDefault()}
			onMouseMove={onHover}
			onClick={onOpen}
		>
			<span className="font-monospace">
				{ticker === null ? (
					"—"
				) : (
					<MatchedText text={ticker} needle={tickerMatched ? needle : ""} />
				)}
			</span>
			<span className="truncate">
				<MatchedText
					text={listing.name}
					needle={group === "name" ? needle : ""}
				/>
			</span>
			{byCik ? (
				<span className="col-start-2 font-monospace text-xs">
					CIK <MatchedText text={listing.cik} needle={needle} />
				</span>
			) : null}
		</div>
	);
}

/** What the footer says while a prefix limits the search to one field. */
const SCOPE_LINE: Record<FieldScope, string> = {
	ticker: "Searching tickers only.",
	cik: "Searching CIKs only.",
	name: "Searching names only.",
};

/**
 * The footer of a company search panel. Without a prefix in `query`, it names
 * the prefixes of `SCOPE_PREFIXES` that limit the search to one field. With
 * one, it names that field. It is a polite live region, so a screen reader
 * reads the change of scope. The field of the search points at it by `id`
 * with `aria-describedby`.
 */
export function CompanySearchHint({
	id,
	query,
}: {
	readonly id: string;
	readonly query: string;
}) {
	const { scope } = scopeOf(query);
	const prefixes = Object.keys(SCOPE_PREFIXES);
	return (
		<p
			id={id}
			aria-live="polite"
			className="max-w-none border-t border-border px-4 py-2 text-xs text-muted-foreground"
		>
			{scope === "any" ? (
				<>
					Narrow with{" "}
					{prefixes.map((prefix, index) => (
						<Fragment key={prefix}>
							{index === 0
								? null
								: index === prefixes.length - 1
									? ", or "
									: ", "}
							<kbd className="font-monospace">{prefix}</kbd>
						</Fragment>
					))}
					.
				</>
			) : (
				SCOPE_LINE[scope]
			)}
		</p>
	);
}

/** The id of the option at `index` of the listbox `listId`. */
export function optionId(listId: string, index: number): string {
	return `${listId}-option-${index}`;
}

/**
 * `text` with the best place of `needle` in ink, as `bestHit` finds it. An
 * empty `needle` leaves the text as it is.
 */
function MatchedText({
	text,
	needle,
}: {
	readonly text: string;
	readonly needle: string;
}): ReactNode {
	const hit = bestHit(text, needle);
	if (hit === null) {
		return text;
	}
	const { at } = hit;
	return (
		<>
			{text.slice(0, at)}
			<span className="text-foreground">
				{text.slice(at, at + needle.length)}
			</span>
			{text.slice(at + needle.length)}
		</>
	);
}
