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
	optionId,
} from "@/components/CompanyOption";
import SearchBar from "@/components/SearchBar";
import { type CompanyListState, useCompanyList } from "@/hooks/useCompanyList";
import { companyPath, matchCompanies, scopeOf } from "@/lib/company/search";
import type { CompanyListing } from "@/lib/company/source";

/** The placeholder and the accessible name of the field. */
const LABEL = "Search by ticker or company";

/**
 * The search of the home page. It finds a company in `companies.json` by
 * ticker, by CIK, or by name, and opens its company page.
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
 */
function HomeSearch() {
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
	const listShown = panelShown && matches.length > 0;
	// A bare prefix such as `cik:` has not searched yet, so it shows no no-match line.
	const searched = scopeOf(query).text !== "";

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

	useEffect(() => {
		if (!enterPending || state.status === "loading") {
			return;
		}
		setEnterPending(false);
		if (state.status === "loaded" && matches.length > 0) {
			openCompany(matches[0].listing);
		}
	}, [enterPending, state.status, matches, openCompany]);

	const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
		const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
		if (step !== undefined && matches.length > 0) {
			event.preventDefault();
			setOpen(true);
			setActiveIndex((index) =>
				index === -1 && step === -1
					? matches.length - 1
					: (index + step + matches.length) % matches.length,
			);
		} else if (event.key === "Enter" && listShown) {
			event.preventDefault();
			openCompany(matches[Math.max(activeIndex, 0)].listing);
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
		<div className="relative w-full max-w-xl text-left">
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
				<CompanyMatchList
					listId={listId}
					label="Companies"
					matches={matches}
					activeIndex={activeIndex}
					hidden={!listShown}
					onHover={setActiveIndex}
					onPick={(match) => openCompany(match.listing)}
				/>
				{panelShown && !listShown && (searched || state.status !== "loaded") ? (
					<p
						role="status"
						className="px-3 py-2.5 text-sm text-muted-foreground"
					>
						{statusLine(state.status, query)}
					</p>
				) : null}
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
