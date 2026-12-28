import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router";

import HomeSearch from "@/components/HomeSearch";
import { ColumnPicker } from "@/components/screener/ColumnPicker";
import { CompanyPreview } from "@/components/screener/CompanyPreview";
import { FilterRow } from "@/components/screener/FilterRow";
import { FilterSheet } from "@/components/screener/FilterSheet";
import { NoMatch } from "@/components/screener/NoMatch";
import { ScreenerList } from "@/components/screener/ScreenerList";
import { ScreenerTable } from "@/components/screener/ScreenerTable";
import {
	DEFAULT_COLUMNS,
	columnsOf,
	showSortedColumn,
	toggleColumn,
} from "@/components/screener/ScreenerTable.logic";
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
	isMoney,
	countActiveFilters,
	countLeftOut,
	countOtherCurrency,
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
} from "@/components/screener/screenerResults.logic";
import { Button } from "@/components/ui/button";
import { useFocusAfterRemove } from "@/components/ui/filter-chip";
import { useHasCompanyPage } from "@/hooks/useHasCompanyPage";
import { useScreenerSnapshot } from "@/hooks/useScreenerSnapshot";
import {
	parseScreenSettings,
	type ScreenSettings,
} from "@/lib/savedItems/screenSettings";
import type { ScreenerRow } from "@/lib/screener/source";

/** The rows while the data loads. One shared array keeps the memo of the results stable. */
const NO_ROWS: readonly ScreenerRow[] = [];

/** How many results the table and the list show at first, and add per "Show more". */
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
 * loader under its headers, and the list on a phone does the same. If the file
 * fails to load, one line and a "Try again" button take the place of the
 * results. A file without companies shows one line that says so.
 *
 * The search opens the page of any company, as on the home page. Its last
 * entry limits the table to the companies whose name or ticker holds the text.
 *
 * The filter row above the results and the heads of the table set a range per
 * figure, and both always agree. A line under the count gives the number of
 * companies that a filter leaves out for a missing value or for its currency. If
 * the reader sorts by an amount and the results hold more than one currency, the
 * line says that the companies are grouped by currency. If no company
 * matches, the page offers to take each filter away.
 *
 * The results cover the active companies. If some company of the file
 * stopped filing, the menu "More" at the end of the filter row holds the
 * switch that adds the others. If no company is active, one line says so and
 * the menu stays in reach.
 *
 * The menu "Columns" beside the count sets which figures the table shows. If the
 * reader hides the figure that sorts the table, the names sort it again.
 *
 * Below 768 px, the table turns into a list with four figures per company, and
 * the button "Filters" opens a sheet that sets the filters.
 * The layout is recorded in DESIGN.md §7.
 *
 * A link opens a saved screen through the router state `screen`, which holds its
 * settings. The page starts with its filters, sort, columns, and switch for
 * companies that stopped filing, and the reader can change them. If the settings are
 * unreadable, the page starts as usual.
 */
export default function StockScreener({
	pageSize = PAGE_SIZE,
}: StockScreenerProps) {
	const { key, state } = useLocation();
	const initialSettings = parseScreenSettings(state?.screen);

	// A new key starts the screener again, so a second screen replaces the first.
	// Without a saved screen the key stays the same, so a press on "Screener" in the
	// header keeps the filters.
	return (
		<Screener
			key={initialSettings === null ? "plain" : key}
			pageSize={pageSize}
			initialSettings={initialSettings}
		/>
	);
}

/** The screener, which starts with `initialSettings`. */
function Screener({
	pageSize,
	initialSettings,
}: {
	pageSize: number;
	/** The settings of the saved screen, or `null` for the usual start. */
	initialSettings: ScreenSettings | null;
}) {
	const { state, retry } = useScreenerSnapshot();
	const [filters, setFilters] = useState<FilterState>(
		initialSettings?.filters ?? EMPTY_FILTERS,
	);
	const [includeStoppedFilers, setIncludeStoppedFilers] = useState(
		initialSettings?.includeStoppedFilers ?? false,
	);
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
					<div data-travel="title" className="flex flex-col gap-2">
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
					data-travel="results"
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
							initialSettings={initialSettings}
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
 * The count, the filter row, the table or the list, the notes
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
	initialSettings,
	stoppedFilersShown,
	onStoppedFilersChange,
}: {
	rows: readonly ScreenerRow[] | null;
	/** The date of the data, or `null` while the data loads. */
	asOf: string | null;
	pageSize: number;
	/** The settings of the saved screen, or `null` for the usual start. */
	initialSettings: ScreenSettings | null;
	filters: FilterState;
	onFiltersChange: (update: (previous: FilterState) => FilterState) => void;
	/** Whether the results hold the companies that stopped filing, or `null` when none did. */
	stoppedFilersShown: boolean | null;
	onStoppedFilersChange: (shown: boolean) => void;
}) {
	const [sortConfig, setSortConfig] = useState<SortConfig>(
		initialSettings?.sort ?? DEFAULT_SORT,
	);
	const [columns, setColumns] = useState(
		initialSettings === null
			? DEFAULT_COLUMNS
			: showSortedColumn(
					columnsOf(initialSettings.columns),
					initialSettings.sort.field,
				),
	);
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
	const activeCount = countActiveFilters(filters, stoppedFilersShown === true);
	const leftOutCount = useMemo(
		() => countLeftOut(universe, filters),
		[universe, filters],
	);
	const otherCurrencyCount = useMemo(
		() => countOtherCurrency(universe, filters),
		[universe, filters],
	);
	const sortsCurrenciesApart =
		sortConfig.field !== "name" &&
		isMoney(sortConfig.field) &&
		new Set(results.map(({ currency }) => currency)).size > 1;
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
		onFiltersChange(() => EMPTY_FILTERS);
		onStoppedFilersChange(false);
	};
	// If no company is active, "More" is the only button left after "Clear all".
	const someActive = universe.some((row) => row.active);
	const clearAllAndFocus = () => {
		focusFilters(someActive ? "first" : "last");
		clearAll();
	};
	const clearAllInSheet = () => {
		// The sheet goes with the last company. Otherwise it stays open and keeps the focus.
		if (!someActive) focusFilters("last");
		clearAll();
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
		setColumns((previous) => showSortedColumn(previous, field));
		showFirstRow();
	};
	const toggleColumnOf = (field: NumericRowField) => {
		setColumns((previous) => toggleColumn(previous, field));
		// A hidden figure must not decide the order of the rows.
		const hides = columns.some((column) => column.field === field);
		if (hides && sortConfig.field === field) setSortConfig(DEFAULT_SORT);
	};
	const filterByColumn = (field: NumericRowField, range: Range) => {
		onFiltersChange((previous) => setRange(previous, field, range));
		showFirstRow();
	};

	// After "Show more", focus moves to the first new row, because the button
	// unmounts once every result shows. The table and the list both render,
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
				onClearAll={clearAllAndFocus}
			/>
		) : null;

	return (
		<>
			<div className="flex flex-col gap-1">
				{noneActive ? null : (
					<div className="flex min-h-11 items-center gap-x-3 md:gap-x-5 md:min-h-[36px] md:pointer-coarse:min-h-11">
						{rows === null ? null : (
							// A fixed height, so the line does not grow when the web font
							// or "Clear all filters" arrives.
							<p
								aria-live="polite"
								className="h-8 text-left leading-8 whitespace-nowrap pointer-coarse:h-11 pointer-coarse:leading-11 max-[389px]:flex max-[389px]:items-center max-[389px]:gap-2"
							>
								<span className="font-sans-serif text-[1.667rem] leading-none font-medium tracking-tight tabular-nums md:text-[2rem]">
									{results.length.toLocaleString("en-US")}
								</span>{" "}
								{/* Beside "Filters", the narrowest phones have room for two short lines. */}
								<span className="text-base text-muted-foreground max-[389px]:w-[5em] max-[389px]:text-sm max-[389px]:leading-tight max-[389px]:whitespace-normal">
									of {rows.length.toLocaleString("en-US")} companies
								</span>
							</p>
						)}
						{activeCount > 0 && rows !== null ? (
							// On a phone, the sheet of "Filters" holds this button.
							<Button
								variant="link"
								className="h-[36px] px-0 text-base underline max-md:hidden pointer-coarse:h-11"
								onClick={clearAllAndFocus}
							>
								Clear all filters
							</Button>
						) : null}
						<ColumnPicker
							className="ml-auto max-md:hidden"
							columns={columns}
							onToggle={toggleColumnOf}
						/>
						<div className="ml-auto md:hidden">
							<FilterSheet
								rows={universe}
								matched={results}
								filters={filters}
								activeCount={activeCount}
								onRangeChange={filterByColumn}
								onClearAll={clearAllInSheet}
								disabled={rows === null}
							/>
						</div>
					</div>
				)}
				{noneActive ? null : (
					/* The line keeps its height while the file loads. */
					<p
						aria-live="polite"
						className="min-h-[24px] max-w-none text-left text-sm text-muted-foreground"
					>
						{rows === null ? null : (
							<FilterNote
								hasRange={Object.keys(filters.ranges).length > 0}
								leftOutCount={leftOutCount}
								otherCurrencyCount={otherCurrencyCount}
								sortsCurrenciesApart={sortsCurrenciesApart}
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
							columns={columns}
							filters={filters}
							onRangeChange={filterByColumn}
							loading={rows === null}
							sortConfig={sortConfig}
							onSort={sortByColumn}
							selectedCik={previewOpen ? selectedCik : null}
							onSelect={selectRow}
							noMatches={noMatch}
						/>

						<ScreenerList
							className="md:hidden"
							rows={shown}
							matched={results}
							filters={filters}
							loading={rows === null}
							sortConfig={sortConfig}
							onSort={sortByColumn}
							selectedCik={previewOpen ? selectedCik : null}
							onSelect={selectRow}
							noMatches={noMatch}
						/>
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
						Amounts are in the currency that each company reports in. Filters,
						distributions, and medians of amounts cover companies in US dollars
						only. Flows cover the trailing twelve months.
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

/** The line under the count: what the filters leave out, why a sort by an amount groups the companies by currency, or what the reader can do. */
function FilterNote({
	hasRange,
	leftOutCount,
	otherCurrencyCount,
	sortsCurrenciesApart,
}: {
	hasRange: boolean;
	/** The companies that a filter leaves out for a missing value. */
	leftOutCount: number;
	/** The companies that a filter leaves out for their currency. */
	otherCurrencyCount: number;
	/** Whether the results sort by money and hold more than one currency. */
	sortsCurrenciesApart: boolean;
}) {
	const notes = [
		hasRange &&
			leftOutCount === 0 &&
			otherCurrencyCount === 0 &&
			"No company is left out for a missing value.",
		leftOutCount > 0 && (
			<>
				<span className="font-monospace">
					{leftOutCount.toLocaleString("en-US")}
				</span>{" "}
				more{" "}
				{leftOutCount === 1
					? "matches otherwise, but lacks a value."
					: "match otherwise, but lack a value."}
			</>
		),
		otherCurrencyCount > 0 && (
			<>
				<span className="font-monospace">
					{otherCurrencyCount.toLocaleString("en-US")}
				</span>{" "}
				{otherCurrencyCount === 1
					? "reports in another currency, so its amounts do not compare."
					: "report in another currency, so their amounts do not compare."}
			</>
		),
		sortsCurrenciesApart &&
			"Companies are grouped by currency, US dollars first, because amounts in two currencies do not compare.",
	].filter((note) => note !== false);
	if (notes.length === 0) return "Choose a filter, or sort by a column.";
	return notes.map((note, index) => (
		// biome-ignore lint/suspicious/noArrayIndexKey: the notes hold no state, and their order is fixed.
		<Fragment key={index}>
			{index > 0 && " "}
			{note}
		</Fragment>
	));
}
