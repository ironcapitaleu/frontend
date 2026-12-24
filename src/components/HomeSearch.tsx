import {
	type KeyboardEvent,
	useCallback,
	useEffect,
	useId,
	useMemo,
	useState,
} from "react";
import { useNavigate } from "react-router";

import {
	CompanyMatchList,
	CompanySearchHint,
	LimitTableOption,
	optionId,
} from "@/components/CompanyOption";
import SearchBar from "@/components/SearchBar";
import { type CompanyListState, useCompanyList } from "@/hooks/useCompanyList";
import { companyPath, matchCompanies, scopeOf } from "@/lib/company/search";
import type { CompanyListing } from "@/lib/company/source";
import { cn } from "@/lib/utils";

/** The placeholder and the accessible name of the field. */
const LABEL = "Search by ticker or company";

/** The props of a {@link HomeSearch}. */
export interface HomeSearchProps {
	/**
	 * Called with the text of the query when the reader picks "Show every name
	 * with". Without it, the search has no such entry.
	 */
	onLimitTable?: (text: string) => void;
	/** Extra classes of the search, such as its width. */
	className?: string;
}

/**
 * The search of the home page and of the screener. It finds a company in
 * `companies.json` by ticker, by CIK, or by name, and opens its company page.
 *
 * The field is a combobox over the `SearchBar`. It reads the company list
 * through the list source of the nearest `CompanySourceProvider`, which
 * requests `companies.json` once per page load. Below the field, one panel
 * shows a loading line, an error line, a no-match line, or up to eight matches
 * in the groups of `CompanyMatchList`. Under a loaded list, the footer of
 * `CompanySearchHint` holds the chips that limit the search to one field, and
 * a legend of the prefixes.
 *
 * The arrow keys move through the matches, Enter opens the active match or
 * the first one, and Escape closes the panel. A click opens a match too.
 * Enter while the list loads opens the first match once the list arrives,
 * unless Escape or a blur closes the panel first.
 * After a failed load, the next input loads the list again.
 *
 * With `onLimitTable`, the list ends with "Show every name with" and the text
 * of the query. The entry stands alone if no company matches or the list did
 * not load, and Enter then picks it. A pick empties the field. A query with a
 * prefix, such as `name:`, has no such entry.
 */
function HomeSearch({ onLimitTable, className }: HomeSearchProps) {
	const navigate = useNavigate();
	const listId = useId();
	const hintId = useId();
	const [query, setQuery] = useState("");
	const [open, setOpen] = useState(false);
	const [activeIndex, setActiveIndex] = useState(-1);
	const [enterPending, setEnterPending] = useState(false);
	const { state, retry } = useCompanyList();
	const matches = useMemo(
		() =>
			state.status === "loaded" ? matchCompanies(state.listings, query) : [],
		[state, query],
	);
	const panelShown = open && query.trim() !== "";
	const { scope, text } = scopeOf(query);
	// A bare prefix such as `cik:` has not searched yet, so it shows no no-match line.
	const searched = text !== "";
	// The entry does not show while the list loads, because the matches then take
	// its place under the pointer. The table compares names and tickers together,
	// so a query with a prefix has no entry.
	const limitsTable =
		onLimitTable !== undefined &&
		state.status !== "loading" &&
		searched &&
		scope === "any";
	const optionCount = matches.length + (limitsTable ? 1 : 0);
	const listShown = panelShown && optionCount > 0;

	/** Sets the query from the field or a chip, and opens the panel on it. */
	const changeQuery = (value: string) => {
		setQuery(value);
		setOpen(true);
		setActiveIndex(-1);
		setEnterPending(false);
		if (state.status === "failed") retry();
	};

	/** Closes the panel and drops an Enter that waits for the list. */
	const close = () => {
		setOpen(false);
		setEnterPending(false);
	};

	const openCompany = useCallback(
		(listing: CompanyListing) => {
			setOpen(false);
			navigate(companyPath(listing));
		},
		[navigate],
	);

	const limitTable = useCallback(() => {
		setOpen(false);
		setQuery("");
		setActiveIndex(-1);
		onLimitTable?.(text);
	}, [onLimitTable, text]);

	/** Picks the option at `index`: a match, or the entry after the matches. */
	const pick = (index: number) => {
		if (index < matches.length) openCompany(matches[index].listing);
		else limitTable();
	};

	useEffect(() => {
		if (!enterPending || state.status === "loading") {
			return;
		}
		setEnterPending(false);
		if (state.status !== "loaded") return;
		if (matches.length > 0) openCompany(matches[0].listing);
		else if (limitsTable) limitTable();
	}, [
		enterPending,
		state.status,
		matches,
		openCompany,
		limitsTable,
		limitTable,
	]);

	const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
		if (step !== undefined && optionCount > 0) {
			event.preventDefault();
			setOpen(true);
			setActiveIndex((index) =>
				index === -1 && step === -1
					? optionCount - 1
					: (index + step + optionCount) % optionCount,
			);
		} else if (event.key === "Enter" && listShown) {
			event.preventDefault();
			pick(Math.max(activeIndex, 0));
		} else if (
			event.key === "Enter" &&
			panelShown &&
			state.status === "loading"
		) {
			event.preventDefault();
			setEnterPending(true);
		} else if (event.key === "Escape" && panelShown) {
			// Keeps the browser from clearing the search field on the same key.
			event.preventDefault();
			close();
		}
	};

	return (
		<div
			data-slot="home-search"
			className={cn("relative w-full max-w-xl text-left", className)}
		>
			<SearchBar
				role="combobox"
				aria-label={LABEL}
				placeholder={LABEL}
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
				value={query}
				onChange={(event) => changeQuery(event.target.value)}
				onKeyDown={onKeyDown}
				onFocus={() => setOpen(true)}
				onBlur={close}
			/>
			<div
				hidden={!panelShown}
				className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10"
			>
				{panelShown &&
				matches.length === 0 &&
				(searched || state.status !== "loaded") ? (
					<p
						role="status"
						className="px-4 py-2.5 text-sm text-muted-foreground"
					>
						{statusLine(state.status, query)}
					</p>
				) : null}
				<CompanyMatchList
					listId={listId}
					label="Companies"
					matches={matches}
					activeIndex={activeIndex}
					hidden={!listShown}
					onHover={setActiveIndex}
					onPick={(match) => openCompany(match.listing)}
				>
					{limitsTable ? (
						<LimitTableOption
							id={optionId(listId, matches.length)}
							text={text}
							active={activeIndex === matches.length}
							onHover={() => setActiveIndex(matches.length)}
							onPick={limitTable}
						/>
					) : null}
				</CompanyMatchList>
				{panelShown && state.status === "loaded" ? (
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

function statusLine(status: CompanyListState["status"], query: string): string {
	if (status === "failed") {
		return "The company list did not load. Type to try again.";
	}
	if (status === "loaded") {
		return `No company matches “${query.trim()}”.`;
	}
	return "Loading the company list…";
}

export default HomeSearch;
