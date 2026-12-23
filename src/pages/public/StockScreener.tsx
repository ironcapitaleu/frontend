import { useEffect, useMemo, useRef, useState } from "react";

import HomeSearch from "@/components/HomeSearch";
import { CompanyPreview } from "@/components/screener/CompanyPreview";
import { FilterRow } from "@/components/screener/FilterRow";
import { NoMatch } from "@/components/screener/NoMatch";
import { ScreenerResultCard } from "@/components/screener/ScreenerResultCard";
import {
	LATE_FADE_IN,
	ScreenerTable,
} from "@/components/screener/ScreenerTable";
import {
	DEFAULT_SORT,
	EMPTY_FILTERS,
	type FilterKey,
	type FilterState,
	type SortConfig,
	type SortField,
	clearFilter,
	companiesShown,
	hasStoppedFilers,
	describeActiveFilters,
	countLeftOut,
	filterRows,
	nextSortConfig,
	setRange,
	sortRows,
	type NumericRowField,
	type Range,
} from "@/components/screener/screener.logic";
import {
	type PageStep,
	pageStepFor,
	sortId,
	sortMenuOptions,
} from "@/components/screener/screenerResults.logic";
import { BrandLoader } from "@/components/ui/brand-loader";
import { Button } from "@/components/ui/button";
import { useFocusAfterRemove } from "@/components/ui/filter-chip";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { useHasCompanyPage } from "@/hooks/useHasCompanyPage";
import { useScreenerSnapshot } from "@/hooks/useScreenerSnapshot";
import type { ScreenerRow } from "@/lib/screener/source";

/** The rows while the data loads. One shared array keeps the memo of the results stable. */
const NO_ROWS: readonly ScreenerRow[] = [];

/** How many results the table and the card list show at first, and add per "Show more". */
const PAGE_SIZE = 25;

export interface StockScreenerProps {
	/** How many results the page shows at first, and adds per "Show more". */
	pageSize?: number;
}

/**
 * The screener page. A serif masthead sits above the search and the results,
 * which open in the order of the names, A to Z. Selecting a result opens the
 * company preview.
 *
 * The line below the results names the date of the data. The masthead does
 * not, because a text that arrives with the file moves the eye to it.
 *
 * The page reads `screener.json` through the source of the nearest
 * `ScreenerSourceProvider`. While the file loads, the table shows the brand
 * loader under its headers, and on a phone the loader stands in for the
 * cards. If the file fails to load, one line and a "Try again" button
 * take the place of the results. A file without companies shows one line
 * that says so.
 *
 * The search opens the page of any company, as on the home page. Its last
 * entry limits the table to the companies whose name or ticker holds the text.
 *
 * The filter row above the results and the heads of the table set a range per
 * figure, and both always agree. A line under the
 * count gives the number of companies that a filter leaves out for a missing
 * value. If no company matches, the page offers to take each filter away.
 *
 * The results cover the active companies. If some company of the file
 * stopped filing, the menu "More" at the end of the filter row holds the
 * switch that adds the others. If no company is active, one line says so and
 * the menu stays in reach.
 *
 * Below 768 px, the table turns into a list of result cards with a sort menu.
 * The layout is recorded in DESIGN.md §7.
 */
export default function StockScreener({
	pageSize = PAGE_SIZE,
}: StockScreenerProps) {
	const { state, retry } = useScreenerSnapshot();
	const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
	const [includeStoppedFilers, setIncludeStoppedFilers] = useState(false);
	const loadedRows = state.status === "loaded" ? state.snapshot.rows : null;
	const shownRows = useMemo(
		() =>
			loadedRows === null
				? null
				: companiesShown(loadedRows, includeStoppedFilers),
		[loadedRows, includeStoppedFilers],
	);

	return (
		<div className="flex-1 bg-background">
			<div className="mx-auto flex w-full max-w-[90rem] flex-col gap-6 px-4 py-8 md:px-8">
				<header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between lg:gap-10">
					<div className="flex flex-col gap-2">
						<h1 className="font-classic text-5xl font-medium md:text-6xl">
							The Screener
						</h1>
						<p className="max-w-[60ch] text-left text-xl text-muted-foreground">
							Fundamentals from SEC filings.
						</p>
					</div>
					<HomeSearch
						className="lg:max-w-md"
						// Only with a table, because the filter row shows the text above it.
						onLimitTable={
							shownRows !== null && shownRows.length > 0
								? (search) =>
										setFilters((previous) => ({ ...previous, search }))
								: undefined
						}
					/>
				</header>

				<section
					aria-label="Results"
					className="flex min-w-0 flex-col gap-4 border-t border-border pt-6"
				>
					{state.status === "failed" ? (
						<div className="flex flex-col items-start gap-4 py-12">
							<p className="text-lg text-muted-foreground">
								The screener data did not load.
							</p>
							<Button
								variant="outline"
								className="btn-tactile h-11 px-4 text-lg"
								onClick={retry}
							>
								Try again
							</Button>
						</div>
					) : loadedRows !== null && loadedRows.length === 0 ? (
						<p className="py-12 text-lg text-muted-foreground">
							The data holds no companies yet.
						</p>
					) : (
						<ScreenerResults
							rows={shownRows}
							asOf={state.status === "loaded" ? state.snapshot.asOf : null}
							pageSize={pageSize}
							filters={filters}
							onFiltersChange={setFilters}
							stoppedFilersShown={
								loadedRows === null || hasStoppedFilers(loadedRows)
									? includeStoppedFilers
									: null
							}
							onStoppedFilersChange={setIncludeStoppedFilers}
						/>
					)}
				</section>
			</div>
		</div>
	);
}

/**
 * The count, the filter row, the table or the cards, the notes
 * with the date of the data, and the company preview. `rows` is `null` while
 * the data loads. With no row to show, one line says that no company files
 * now. The component stays mounted, so the sort survives a trip through that
 * line.
 */
function ScreenerResults({
	rows,
	asOf,
	filters,
	onFiltersChange,
	pageSize,
	stoppedFilersShown,
	onStoppedFilersChange,
}: {
	rows: readonly ScreenerRow[] | null;
	/** The date of the data, or `null` while the data loads. */
	asOf: string | null;
	pageSize: number;
	filters: FilterState;
	onFiltersChange: (update: (previous: FilterState) => FilterState) => void;
	/** Whether the results hold the companies that stopped filing, or `null` when none did. */
	stoppedFilersShown: boolean | null;
	onStoppedFilersChange: (shown: boolean) => void;
}) {
	const [sortConfig, setSortConfig] = useState<SortConfig>(DEFAULT_SORT);
	const [selectedCik, setSelectedCik] = useState<string | null>(null);
	const [previewOpen, setPreviewOpen] = useState(false);
	// A new search never redraws more than one page, because it starts a new step.
	const [step, setStep] = useState<PageStep>({
		count: pageSize,
		rows,
		filters,
		sortConfig,
	});
	const currentStep = pageStepFor(
		step,
		{ rows, filters, sortConfig },
		pageSize,
	);
	if (currentStep !== step) {
		setStep(currentStep);
	}
	const shownCount = currentStep.count;
	const lists = useRef<HTMLDivElement>(null);
	const { scopeRef, removing } = useFocusAfterRemove<HTMLDivElement>();
	// A new object per press, so each press focuses even at the same index.
	const [focusRequest, setFocusRequest] = useState<{ index: number } | null>(
		null,
	);

	const universe = rows ?? NO_ROWS;
	// The sort runs before the filters, so a new filter does not sort the rows again.
	const sorted = useMemo(
		() => sortRows(universe, sortConfig.field, sortConfig.direction),
		[universe, sortConfig],
	);
	const results = useMemo(() => filterRows(sorted, filters), [sorted, filters]);

	const shown = results.slice(0, shownCount);
	const hiddenCount = results.length - shown.length;
	const hasFilter =
		describeActiveFilters(filters).length > 0 || stoppedFilersShown === true;
	const leftOutCount = useMemo(
		() => countLeftOut(universe, filters),
		[universe, filters],
	);
	const selectedRow = universe.find((row) => row.cik === selectedCik) ?? null;
	const hasCompanyPage = useHasCompanyPage(selectedRow?.ticker ?? null);

	const selectRow = (cik: string) => {
		setSelectedCik(cik);
		setPreviewOpen(true);
	};

	const showMore = () => {
		setFocusRequest({ index: shownCount });
		setStep({ count: shownCount + pageSize, rows, filters, sortConfig });
	};

	// The pressed button goes with the filter, so focus moves to a menu button of
	// the filter row. The × of the search is no target: a second Enter on it
	// removes the search too.
	const focusFilters = (position: "first" | "last") => {
		const buttons = [
			...(scopeRef.current?.querySelectorAll<HTMLElement>(
				'button[aria-haspopup="dialog"]',
			) ?? []),
		];
		buttons.at(position === "first" ? 0 : -1)?.focus();
	};
	const clearOne = (field: FilterKey) => {
		focusFilters("first");
		onFiltersChange((previous) => clearFilter(previous, field));
	};
	const clearAll = () => {
		// If no company is active, "More" is the only button left after this.
		focusFilters(universe.some((row) => row.active) ? "first" : "last");
		onFiltersChange(() => EMPTY_FILTERS);
		onStoppedFilersChange(false);
	};

	// The header follows the page, so a reader can sort and filter from far down
	// the list. The new results start at their first row.
	const showFirstRow = () => {
		const list = lists.current;
		if (list !== null && list.getBoundingClientRect().top < 0) {
			list.scrollIntoView({ block: "start", behavior: "instant" });
		}
	};
	const sortByColumn = (field: SortField) => {
		setSortConfig((previous) => nextSortConfig(previous, field));
		showFirstRow();
	};
	const filterByColumn = (field: NumericRowField, range: Range) => {
		onFiltersChange((previous) => setRange(previous, field, range));
		showFirstRow();
	};

	// After "Show more", focus moves to the first new row, because the button
	// unmounts once every result shows. The table and the cards both render,
	// and a row of the hidden layout cannot take focus, so the loop tries the
	// row at `index` in each layout.
	useEffect(() => {
		if (focusRequest === null || lists.current === null) return;
		const { index } = focusRequest;
		const layouts = [
			// The heads hold buttons that open a dialog too, so only the body counts.
			lists.current.querySelector("tbody"),
			lists.current.querySelector('ul[aria-label="Companies"]'),
		];
		for (const layout of layouts) {
			const button = layout?.querySelectorAll<HTMLButtonElement>(
				'button[aria-haspopup="dialog"]',
			)[index];
			button?.focus();
			if (button !== undefined && document.activeElement === button) return;
		}
	}, [focusRequest]);

	const noneActive = rows !== null && rows.length === 0;

	const noMatch =
		rows !== null && results.length === 0 ? (
			<NoMatch
				rows={rows}
				filters={filters}
				onClear={clearOne}
				onClearAll={clearAll}
			/>
		) : null;

	return (
		<>
			<div className="flex flex-col gap-1">
				{noneActive ? null : (
					<div className="flex min-h-[36px] flex-wrap items-center gap-x-5 gap-y-2 md:pointer-coarse:min-h-11">
						{rows === null ? (
							// Holds the line of the count.
							<div
								aria-hidden="true"
								className="h-8 w-full pointer-coarse:h-11 md:hidden"
							/>
						) : (
							// A fixed height, so the line does not grow when the mono font
							// or "Clear all filters" arrives.
							<p
								aria-live="polite"
								className="h-8 text-left leading-8 whitespace-nowrap pointer-coarse:h-11 pointer-coarse:leading-11"
							>
								<span className="font-monospace text-[1.667rem] leading-none font-medium tracking-tight md:text-[2rem]">
									{results.length.toLocaleString("en-US")}
								</span>{" "}
								<span className="text-base text-muted-foreground">
									of {rows.length.toLocaleString("en-US")} companies
								</span>
							</p>
						)}
						{hasFilter && rows !== null ? (
							<Button
								variant="link"
								className="h-[36px] px-0 text-base underline pointer-coarse:h-11"
								onClick={clearAll}
							>
								Clear all filters
							</Button>
						) : null}
						<div className="max-md:w-full">
							<MobileSortSelect
								sortConfig={sortConfig}
								onSortChange={setSortConfig}
							/>
						</div>
					</div>
				)}
				{noneActive ? null : (
					/* The line keeps its height while the file loads. */
					<p
						aria-live="polite"
						className="min-h-[24px] text-left text-sm text-muted-foreground"
					>
						{rows === null ? null : (
							<FilterNote
								hasRange={Object.keys(filters.ranges).length > 0}
								leftOutCount={leftOutCount}
							/>
						)}
					</p>
				)}
				{/* The scope of the focus after a removal. The row keeps its place in
				    the tree, so the switch in "More" keeps the focus when it brings
				    the first companies back. */}
				<div ref={scopeRef} className="min-w-0">
					<FilterRow
						rows={rows}
						filters={filters}
						onFiltersChange={onFiltersChange}
						stoppedFilersShown={stoppedFilersShown}
						onStoppedFilersChange={onStoppedFilersChange}
						onChipRemove={() => removing(0)}
					/>
				</div>
			</div>

			{noneActive ? (
				<p className="py-12 text-left text-lg text-muted-foreground">
					None of these companies still files with the SEC.
				</p>
			) : (
				<>
					<div ref={lists} className="flex flex-col gap-4">
						<ScreenerTable
							className="hidden md:block"
							rows={shown}
							matched={results}
							companies={universe}
							filters={filters}
							onRangeChange={filterByColumn}
							loading={rows === null}
							sortConfig={sortConfig}
							onSort={sortByColumn}
							selectedCik={previewOpen ? selectedCik : null}
							onSelect={selectRow}
							noMatches={noMatch}
						/>

						<div className="md:hidden">
							{rows === null ? (
								<div
									aria-busy="true"
									className="flex min-h-screen items-start justify-center py-16"
								>
									<BrandLoader
										label="Loading companies"
										className={LATE_FADE_IN}
									/>
								</div>
							) : results.length === 0 ? (
								<div className="border-t border-border py-10">{noMatch}</div>
							) : (
								<ul aria-label="Companies" className="border-t border-border">
									{shown.map((row) => (
										<li key={row.cik}>
											<ScreenerResultCard row={row} onSelect={selectRow} />
										</li>
									))}
								</ul>
							)}
						</div>
					</div>

					{hiddenCount > 0 ? (
						<Button
							variant="outline"
							className="btn-tactile h-11 self-center px-4 text-lg"
							onClick={showMore}
						>
							Show {Math.min(pageSize, hiddenCount)} more
						</Button>
					) : null}

					<p className="max-w-none text-left text-base text-muted-foreground">
						Amounts are in the currency that each company reports in. Flows
						cover the trailing twelve months.
						{asOf === null ? null : (
							<>
								{" "}
								Data as of <span className="font-monospace">{asOf}</span>.
							</>
						)}
					</p>

					<CompanyPreview
						row={selectedRow}
						hasCompanyPage={hasCompanyPage}
						companies={universe}
						results={results}
						onStep={setSelectedCik}
						filters={filters}
						open={previewOpen}
						onOpenChange={setPreviewOpen}
					/>
				</>
			)}
		</>
	);
}

/** The line under the count: what the filters leave out for a missing value, or what the reader can do. */
function FilterNote({
	hasRange,
	leftOutCount,
}: {
	hasRange: boolean;
	leftOutCount: number;
}) {
	if (!hasRange) return "Choose a filter, or sort by a column.";
	if (leftOutCount === 0) {
		return "No company is left out for a missing value.";
	}
	return (
		<>
			<span className="font-monospace">
				{leftOutCount.toLocaleString("en-US")}
			</span>{" "}
			more{" "}
			{leftOutCount === 1
				? "matches otherwise, but lacks a value."
				: "match otherwise, but lack a value."}
		</>
	);
}

/**
 * The sort menu for the card list. The table headers sort on wider screens.
 */
function MobileSortSelect({
	sortConfig,
	onSortChange,
}: {
	sortConfig: SortConfig;
	onSortChange: (sort: SortConfig) => void;
}) {
	const options = sortMenuOptions(sortConfig);

	return (
		<Select
			value={sortId(sortConfig)}
			onValueChange={(value) => {
				const picked = options.find((option) => sortId(option.sort) === value);
				if (picked) onSortChange(picked.sort);
			}}
		>
			<SelectTrigger aria-label="Sort" className="h-11 text-lg md:hidden">
				<SelectValue>
					{(value: string) =>
						options.find((option) => sortId(option.sort) === value)?.label ??
						"Sort"
					}
				</SelectValue>
			</SelectTrigger>
			<SelectContent>
				{options.map((option) => (
					<SelectItem key={sortId(option.sort)} value={sortId(option.sort)}>
						{option.label}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
