import { type KeyboardEvent, useId, useMemo, useState } from "react";

import {
	CompanyMatchList,
	CompanySearchHint,
	optionId,
} from "@/components/CompanyOption";
import { Input } from "@/components/ui/input";
import { matchCompanies, scopeOf } from "@/lib/company/search";
import { Ticker } from "@/lib/domain/ticker";
import type { CompanyListing } from "@/lib/company/source";

/** The placeholder and the accessible name of the field. */
const LABEL = "Add a company by name or ticker";

/**
 * The search of Side by Side. It finds a company of `listings` by name, by
 * ticker, or by CIK, and hands its main ticker to `onPick`.
 *
 * The field is a combobox. Below it, a panel lists up to eight matches in the
 * groups of `CompanyMatchList`, or a no-match line, above a footer. The panel
 * sits in the flow of the page, so it moves the content below it down and
 * covers no text. The footer holds the chips of `CompanySearchHint` that limit
 * the search to one field, and a legend of the prefixes.
 * The matches leave out the companies of `chosen` and the companies whose first
 * ticker is missing or not valid, because the URL holds the first ticker. A row
 * shows the ticker that matched, and a pick adds the company by its first
 * ticker. The arrow keys move through the matches, Enter picks the active
 * match or the first one, and a click picks a match too.
 * Escape empties the field and calls `onEscape`. A blur calls `onBlur`.
 *
 * @param chosen - The main tickers of the held companies, in upper case.
 */
export function CompanySearch({
	listings,
	chosen,
	onPick,
	onEscape,
	onBlur,
	autoFocus = false,
	className,
}: {
	readonly listings: readonly CompanyListing[];
	readonly chosen: readonly string[];
	readonly onPick: (ticker: string) => void;
	readonly onEscape?: () => void;
	readonly onBlur?: () => void;
	readonly autoFocus?: boolean;
	readonly className?: string;
}) {
	const listId = useId();
	const hintId = useId();
	const [query, setQuery] = useState("");
	const [activeIndex, setActiveIndex] = useState(-1);
	const offered = useMemo(
		() =>
			listings.filter(
				({ tickers }) =>
					tickers.length > 0 &&
					Ticker.tryParse(tickers[0]) !== null &&
					!chosen.includes(mainTicker(tickers)),
			),
		[listings, chosen],
	);
	const matches = matchCompanies(offered, query);
	const panelShown = query.trim() !== "";
	const listShown = panelShown && matches.length > 0;
	// A bare prefix such as `cik:` has not searched yet, so it shows no no-match line.
	const searched = scopeOf(query).text !== "";

	/** Sets the query from the field or a chip. */
	const changeQuery = (value: string) => {
		setQuery(value);
		setActiveIndex(-1);
	};

	const pick = (listing: CompanyListing) => {
		setQuery("");
		setActiveIndex(-1);
		onPick(mainTicker(listing.tickers));
	};

	const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
		if (step !== undefined && matches.length > 0) {
			event.preventDefault();
			setActiveIndex((index) =>
				index === -1 && step === -1
					? matches.length - 1
					: (index + step + matches.length) % matches.length,
			);
		} else if (event.key === "Enter" && listShown) {
			event.preventDefault();
			pick(matches[Math.max(activeIndex, 0)].listing);
		} else if (event.key === "Escape") {
			// Keeps the browser from clearing the field on the same key.
			event.preventDefault();
			setQuery("");
			onEscape?.();
		}
	};

	return (
		<div data-slot="company-search" className={className}>
			<Input
				type="search"
				role="combobox"
				aria-label={LABEL}
				placeholder={LABEL}
				// The whole placeholder fits on a screen of 360 px.
				className="pr-1 md:pr-2.5"
				aria-autocomplete="list"
				aria-expanded={listShown}
				aria-controls={listId}
				aria-describedby={hintId}
				aria-activedescendant={
					listShown && activeIndex >= 0
						? optionId(listId, activeIndex)
						: undefined
				}
				autoComplete="off"
				autoFocus={autoFocus}
				value={query}
				onChange={(event) => changeQuery(event.target.value)}
				onKeyDown={onKeyDown}
				onBlur={onBlur}
			/>
			<div
				hidden={!panelShown}
				className="mt-2 overflow-hidden rounded-lg bg-popover text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10"
			>
				<CompanyMatchList
					listId={listId}
					label="Companies to add"
					matches={matches}
					activeIndex={activeIndex}
					hidden={!listShown}
					onHover={setActiveIndex}
					onPick={(match) => pick(match.listing)}
				/>
				{panelShown && !listShown && searched ? (
					<p
						role="status"
						className="px-4 py-2.5 text-sm text-muted-foreground"
					>
						No company to add matches “{query.trim()}”.
					</p>
				) : null}
				{panelShown ? (
					<CompanySearchHint
						id={hintId}
						query={query}
						onQueryChange={changeQuery}
					/>
				) : null}
			</div>
		</div>
	);
}

/** The main ticker of a company, in upper case, as the URL of Side by Side holds it. */
function mainTicker(tickers: readonly string[]): string {
	return tickers[0].toUpperCase();
}
