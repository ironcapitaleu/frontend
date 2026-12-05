import {
	type KeyboardEvent,
	useCallback,
	useEffect,
	useId,
	useMemo,
	useState,
} from "react";
import { useNavigate } from "react-router";

import SearchBar from "@/components/SearchBar";
import { useCompanyListings } from "@/hooks/useCompanyListings";
import { companyPath, matchCompanies, pageTicker } from "@/lib/company/search";
import type { CompanyListing } from "@/lib/company/source";
import { cn } from "@/lib/utils";

/** The placeholder and the accessible name of the field. */
const LABEL = "Search by ticker or company";

/**
 * The search of the home page. It finds a company in `companies.json` by
 * ticker or by name and opens its company page.
 *
 * The field is a combobox over the `SearchBar`. The first input loads the
 * company list through the nearest `CompanySourceProvider`, so the page asks
 * for no file before the visitor types. Below the field, one panel shows a
 * loading line, an error line, a no-match line, or up to eight matches.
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
	const [query, setQuery] = useState("");
	const [open, setOpen] = useState(false);
	const [activeIndex, setActiveIndex] = useState(-1);
	const [requested, setRequested] = useState(false);
	const [enterPending, setEnterPending] = useState(false);
	const { state, retry } = useCompanyListings(requested);
	const matches = useMemo(
		() =>
			state.status === "loaded" ? matchCompanies(state.listings, query) : [],
		[state, query],
	);
	const panelShown = open && query.trim() !== "";
	const listShown = panelShown && matches.length > 0;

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
			openCompany(matches[0]);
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
			openCompany(matches[Math.max(activeIndex, 0)]);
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
				aria-activedescendant={
					listShown && activeIndex >= 0
						? optionId(listId, activeIndex)
						: undefined
				}
				autoComplete="off"
				value={query}
				onChange={(event) => {
					setQuery(event.target.value);
					setOpen(true);
					setActiveIndex(-1);
					setEnterPending(false);
					setRequested(true);
					if (state.status === "failed") retry();
				}}
				onKeyDown={onKeyDown}
				onFocus={() => setOpen(true)}
				onBlur={close}
			/>
			<div
				hidden={!panelShown}
				className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10"
			>
				<div
					id={listId}
					role="listbox"
					aria-label="Companies"
					hidden={!listShown}
					className="flex flex-col p-1"
				>
					{matches.map((listing, index) => (
						<MatchOption
							key={listing.cik}
							id={optionId(listId, index)}
							listing={listing}
							active={index === activeIndex}
							onHover={() => setActiveIndex(index)}
							onOpen={() => openCompany(listing)}
						/>
					))}
				</div>
				{panelShown && !listShown ? (
					<p
						role="status"
						className="px-3 py-2.5 text-sm text-muted-foreground"
					>
						{statusLine(state.status, query)}
					</p>
				) : null}
			</div>
		</div>
	);
}

/** One match: the ticker in mono, or the CIK for a company without a ticker, then the name. */
function MatchOption({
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
			<span className="truncate">{listing.name}</span>
		</div>
	);
}

function statusLine(status: string, query: string): string {
	if (status === "failed") {
		return "The company list did not load. Type to try again.";
	}
	if (status === "loaded") {
		return `No company matches “${query.trim()}”.`;
	}
	return "Loading the company list…";
}

function optionId(listId: string, index: number): string {
	return `${listId}-option-${index}`;
}

export default HomeSearch;
