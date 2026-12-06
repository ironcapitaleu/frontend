import { type KeyboardEvent, useId, useMemo, useState } from "react";

import { CompanyOption, optionId } from "@/components/CompanyOption";
import { Input } from "@/components/ui/input";
import { matchCompanies } from "@/lib/company/search";
import { Ticker } from "@/lib/domain/ticker";
import type { CompanyListing } from "@/lib/company/source";
import { cn } from "@/lib/utils";

/** The placeholder and the accessible name of the field. */
const LABEL = "Add a company by name or ticker";

/**
 * The search of Side by Side. It finds a company of `listings` by name or by
 * ticker and hands its main ticker to `onPick`.
 *
 * The field is a combobox. Below it, a panel lists up to eight matches, or a
 * no-match line. The matches leave out the companies of `chosen` and the
 * companies without a ticker. The arrow keys move through the matches, Enter
 * picks the active match or the first one, and a click picks a match too.
 * Escape empties the field and calls `onEscape`. A blur calls `onBlur`. The
 * matches offer only companies whose first ticker is valid, so the row shows
 * the ticker that the URL takes.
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
	const [query, setQuery] = useState("");
	const [activeIndex, setActiveIndex] = useState(-1);
	const offered = useMemo(
		() =>
			listings.filter(
				({ tickers }) =>
					tickers.length > 0 &&
					Ticker.isValid(tickers[0]) &&
					!chosen.includes(mainTicker(tickers)),
			),
		[listings, chosen],
	);
	const matches = matchCompanies(offered, query);
	const panelShown = query.trim() !== "";
	const listShown = panelShown && matches.length > 0;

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
			pick(matches[Math.max(activeIndex, 0)]);
		} else if (event.key === "Escape") {
			// Keeps the browser from clearing the field on the same key.
			event.preventDefault();
			setQuery("");
			onEscape?.();
		}
	};

	return (
		<div data-slot="company-search" className={cn("relative", className)}>
			<Input
				type="search"
				role="combobox"
				aria-label={LABEL}
				placeholder={LABEL}
				aria-autocomplete="list"
				aria-expanded={listShown}
				aria-controls={listId}
				aria-activedescendant={
					listShown && activeIndex >= 0
						? optionId(listId, activeIndex)
						: undefined
				}
				autoComplete="off"
				autoFocus={autoFocus}
				value={query}
				onChange={(event) => {
					setQuery(event.target.value);
					setActiveIndex(-1);
				}}
				onKeyDown={onKeyDown}
				onBlur={onBlur}
			/>
			<div
				hidden={!panelShown}
				className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-lg bg-popover text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10"
			>
				<div
					id={listId}
					role="listbox"
					aria-label="Companies to add"
					hidden={!listShown}
					className="flex flex-col p-1"
				>
					{matches.map((listing, index) => (
						<CompanyOption
							key={listing.cik}
							id={optionId(listId, index)}
							listing={listing}
							active={index === activeIndex}
							onHover={() => setActiveIndex(index)}
							onOpen={() => pick(listing)}
						/>
					))}
				</div>
				{panelShown && !listShown ? (
					<p
						role="status"
						className="px-3 py-2.5 text-sm text-muted-foreground"
					>
						No company to add matches “{query.trim()}”.
					</p>
				) : null}
			</div>
		</div>
	);
}

/** The main ticker of a company, in upper case, as the URL of Side by Side holds it. */
function mainTicker(tickers: readonly string[]): string {
	return tickers[0].toUpperCase();
}
