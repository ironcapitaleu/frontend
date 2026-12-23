import {
	Fragment,
	type MouseEvent,
	type ReactNode,
	useId,
	useState,
} from "react";

import { HelpToggle, PRESSED } from "@/components/ui/help-toggle";
import {
	bestHit,
	type CompanyMatch,
	type FieldScope,
	type MatchGroup,
	SCOPE_PREFIXES,
	type SearchScope,
	scopeOf,
	withScope,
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
 * of the indexes. `children` holds an option of the caller after the matches.
 */
export function CompanyMatchList({
	listId,
	label,
	matches,
	activeIndex,
	hidden,
	onHover,
	onPick,
	children,
}: {
	readonly listId: string;
	readonly label: string;
	readonly matches: readonly CompanyMatch[];
	readonly activeIndex: number;
	readonly hidden: boolean;
	readonly onHover: (index: number) => void;
	readonly onPick: (match: CompanyMatch) => void;
	readonly children?: ReactNode;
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
			{children}
		</div>
	);
}

/**
 * The last option of the company search on the screener. It names `text`, which
 * limits the table, and takes the pointer and the keys as a match does.
 */
export function LimitTableOption({
	id,
	text,
	active,
	onHover,
	onPick,
}: {
	readonly id: string;
	readonly text: string;
	readonly active: boolean;
	readonly onHover: () => void;
	readonly onPick: () => void;
}) {
	return (
		// biome-ignore lint/a11y/useKeyWithClickEvents: the combobox field handles the keys.
		<div
			id={id}
			role="option"
			tabIndex={-1}
			aria-selected={active}
			className={cn(
				"cursor-pointer truncate rounded-md px-3 py-2 text-sm text-muted-foreground not-first:mt-1 pointer-coarse:py-3",
				active && "bg-accent",
			)}
			// Keeps focus in the field, so its blur does not close the panel before the click.
			onMouseDown={(event) => event.preventDefault()}
			onMouseMove={onHover}
			onClick={onPick}
		>
			Show every name with{" "}
			<span className="font-medium text-foreground">“{text}”</span>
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

/** What the footer tells a screen reader while a prefix limits the search to one field. */
const SCOPE_LINE: Record<FieldScope, string> = {
	ticker: "Searching tickers only.",
	cik: "Searching CIKs only.",
	name: "Searching names only.",
};

/**
 * What each field of a prefix holds, as the footer names it: the legend line,
 * the line that asks for the text after a bare prefix, and the example value.
 * The order of the keys sets the order of the field chips.
 */
const FIELD_WORDS: Record<
	FieldScope,
	{ field: string; noun: string; sample: string }
> = {
	ticker: { field: "Tickers", noun: "a ticker", sample: "brk-b" },
	cik: { field: "CIKs", noun: "a CIK", sample: "1067983" },
	name: { field: "Names", noun: "a company name", sample: "berkshire" },
};

/** The chips of the footer, in their order on screen. */
const SCOPE_CHIPS: readonly { scope: SearchScope; label: string }[] = [
	{ scope: "any", label: "All" },
	...(Object.keys(FIELD_WORDS) as FieldScope[]).map((scope) => ({
		scope,
		label: FIELD_WORDS[scope].field,
	})),
];

/** The look of a prefix or an example in the footer: inline code, as a person types it. */
const CODE =
	"rounded border border-border bg-accent px-1 font-monospace text-foreground";

/**
 * Grows the hit area of a chip to 44 px in height without a larger pill. The
 * area grows by 2 px at the sides only, so the areas of two chips never
 * overlap. A short chip such as "All" stays below 44 px in width, because
 * the four chips and the "?" fit one line, at 390 px and in the 320 px
 * popover of Side by Side, only at this size.
 */
const TAP_AREA =
	"after:absolute after:-inset-x-0.5 after:-inset-y-2.5 after:content-['']";

/**
 * Keeps the focus in the search field when a button of the footer is pressed,
 * so the panel stays open and the next key types into the field.
 */
const keepFocus = (event: MouseEvent) => event.preventDefault();

/**
 * The footer of a company search panel: a row of chips, "All", "Tickers",
 * "CIKs", and "Names", and a "?" that opens a legend of the prefixes. A chip
 * writes its prefix into the query through `onQueryChange`, as typing it
 * does, and a typed prefix presses its chip. "All" drops the prefix.
 *
 * The buttons keep the focus in the field and stay out of the tab order. A
 * keyboard user types the prefix instead, and the description says how. The
 * description is a polite live region with `id`, so a screen reader reads the
 * change of scope. The field points at it with `aria-describedby`.
 */
export function CompanySearchHint({
	id,
	query,
	onQueryChange,
}: {
	readonly id: string;
	readonly query: string;
	readonly onQueryChange: (query: string) => void;
}) {
	const { scope, text } = scopeOf(query);
	// A bare prefix has searched nothing yet, so the footer asks for the text.
	const asksForText = scope !== "any" && text === "";
	const [legendOpen, setLegendOpen] = useState(false);
	const legendId = useId();
	const prefixes = Object.keys(SCOPE_PREFIXES);
	return (
		<div
			className={cn(
				"text-xs text-muted-foreground",
				!asksForText && "border-t border-border",
			)}
		>
			<p id={id} aria-live="polite" className="sr-only">
				{scope === "any"
					? `Start with ${prefixes.slice(0, -1).join(", ")}, or ${prefixes.at(-1)} to search one field.`
					: asksForText
						? `${SCOPE_LINE[scope]} Type ${FIELD_WORDS[scope].noun}, such as ${FIELD_WORDS[scope].sample}.`
						: SCOPE_LINE[scope]}
			</p>
			{asksForText ? (
				// The live line above reads the same words, so a screen reader hears them once.
				<p aria-hidden="true" className="max-w-none px-4 py-2.5 text-sm">
					Type {FIELD_WORDS[scope].noun}, such as{" "}
					<code className={CODE}>{FIELD_WORDS[scope].sample}</code>
				</p>
			) : null}
			<div
				className={cn(
					"flex flex-wrap items-center gap-1 px-4 py-2",
					asksForText && "border-t border-border",
				)}
			>
				<span className="mr-1">Search in</span>
				{SCOPE_CHIPS.map((chip) => (
					<button
						key={chip.scope}
						type="button"
						tabIndex={-1}
						aria-pressed={chip.scope === scope}
						onMouseDown={keepFocus}
						onClick={() => onQueryChange(withScope(query, chip.scope))}
						className={cn(
							"btn-tactile relative rounded-full border border-border px-2 py-1 hover:text-foreground",
							TAP_AREA,
							chip.scope === scope && PRESSED,
						)}
					>
						{chip.label}
					</button>
				))}
				{/* The hit area of the "?" grows 12 px on three sides and 2 px towards "Names", so it never covers that chip. */}
				<HelpToggle
					open={legendOpen}
					hitArea="after:-inset-y-3 after:-right-3 after:-left-0.5"
					tabIndex={-1}
					className="ml-auto"
					aria-label="What the prefixes do"
					aria-controls={legendId}
					onMouseDown={keepFocus}
					onClick={() => setLegendOpen((open) => !open)}
				/>
			</div>
			<div
				id={legendId}
				{...(!legendOpen && { inert: true })}
				className={cn(
					"grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none",
					legendOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
				)}
			>
				<div className="overflow-hidden">
					<dl className="grid grid-cols-[4.5rem_1fr] items-center gap-y-1.5 border-t border-border px-4 py-2.5">
						{Object.entries(SCOPE_PREFIXES).map(([prefix, field]) => (
							<Fragment key={prefix}>
								<dt>
									<kbd className={CODE}>{prefix}</kbd>
								</dt>
								<dd>
									{FIELD_WORDS[field].field} only, such as{" "}
									<code className={CODE}>
										{prefix}
										{FIELD_WORDS[field].sample}
									</code>
								</dd>
							</Fragment>
						))}
					</dl>
				</div>
			</div>
		</div>
	);
}

/** The id of the option at `index` of the listbox `listId`. */
export function optionId(listId: string, index: number): string {
	return `${listId}-option-${index}`;
}

/**
 * `text` with the best place of `needle` in ink and medium weight, as
 * `bestHit` finds it. An empty `needle` leaves the text as it is.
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
			<span className="font-medium text-foreground">
				{text.slice(at, at + needle.length)}
			</span>
			{text.slice(at + needle.length)}
		</>
	);
}
