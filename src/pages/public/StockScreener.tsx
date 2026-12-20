import { useEffect, useMemo, useRef, useState } from "react";

import { CompanyPreview } from "@/components/screener/CompanyPreview";
import { ScreenerResultCard } from "@/components/screener/ScreenerResultCard";
import { ScreenerSummary } from "@/components/screener/ScreenerSummary";
import { NO_MATCHES, ScreenerTable } from "@/components/screener/ScreenerTable";
import { NUMBER_COLUMNS } from "@/components/screener/ScreenerTable.logic";
import {
	EMPTY_FILTERS,
	type FilterState,
	type SortConfig,
	companiesShown,
	hasStoppedFilers,
	describeActiveFilters,
	filterRows,
	nextSortConfig,
	sortRows,
} from "@/components/screener/screener.logic";
import SearchBar from "@/components/SearchBar";
import { BrandLoader } from "@/components/ui/brand-loader";
import { Button } from "@/components/ui/button";
import { FilterChip, useFocusAfterRemove } from "@/components/ui/filter-chip";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useHasCompanyPage } from "@/hooks/useHasCompanyPage";
import { useScreenerSnapshot } from "@/hooks/useScreenerSnapshot";
import type { ScreenerRow } from "@/lib/screener/source";

/** The rows while the data loads. One shared array keeps the memo of the results stable. */
const NO_ROWS: readonly ScreenerRow[] = [];

/** How many results the table and the card list show at first, and add per "Show more". */
const PAGE_SIZE = 100;

export interface StockScreenerProps {
	/**
	 * How many results the page shows at first, and adds per "Show more".
	 * Defaults to 100. Unit tests pass a small page, so they render a few rows
	 * and stay fast.
	 */
	pageSize?: number;
}

/** The sort choices on a phone, where the table headers are not visible. */
const MOBILE_SORTS: readonly { label: string; sort: SortConfig | null }[] = [
	{ label: "Default order", sort: null },
	{
		label: "Revenue, highest first",
		sort: { field: "revenueTtm", direction: "desc" },
	},
	{
		label: "Revenue growth, highest first",
		sort: { field: "revenueGrowthTtm", direction: "desc" },
	},
	{
		label: "Operating margin, highest first",
		sort: { field: "operatingMarginTtm", direction: "desc" },
	},
	{
		label: "Free cash flow, highest first",
		sort: { field: "freeCashFlowTtm", direction: "desc" },
	},
	{
		label: "Net debt, lowest first",
		sort: { field: "netDebt", direction: "asc" },
	},
];

/**
 * The screener page. A serif masthead with the date of the data sits above
 * the search and the results with their medians. Selecting a result opens the
 * company preview.
 *
 * The page reads `screener.json` through the source of the nearest
 * `ScreenerSourceProvider`. While the file loads, the table shows the brand
 * loader under its headers, and on a phone the loader stands in for the
 * cards. If the file fails to load, one line and a "Try again" button
 * take the place of the results. A file without companies shows one line
 * that says so.
 *
 * The results cover the active companies. If some company of the file
 * stopped filing, the switch "Include companies that stopped filing" adds
 * the others. The switch shows once the file loads. If no company is active,
 * one line says so and the switch stays in reach.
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
							Fundamentals from SEC filings
							{state.status === "loaded" ? (
								<>
									, as of{" "}
									<span className="font-monospace">{state.snapshot.asOf}</span>
								</>
							) : null}
							.
						</p>
					</div>
					<SearchBar
						className="lg:max-w-md"
						placeholder="Search by ticker or company"
						aria-label="Search by ticker or company"
						value={filters.search}
						onChange={(event) =>
							setFilters((previous) => ({
								...previous,
								search: event.target.value,
							}))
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
						<>
							{/* Deviation from DESIGN.md §7: the switch sits above the
							    results, because the page has no filter rail yet. */}
							{loadedRows !== null && hasStoppedFilers(loadedRows) && (
								<div className="flex items-center gap-3">
									<Switch
										id="include-stopped-filers"
										checked={includeStoppedFilers}
										onCheckedChange={setIncludeStoppedFilers}
									/>
									<Label htmlFor="include-stopped-filers" className="text-lg">
										Include companies that stopped filing
									</Label>
								</div>
							)}
							<ScreenerResults
								rows={shownRows}
								pageSize={pageSize}
								filters={filters}
								onFiltersChange={setFilters}
							/>
						</>
					)}
				</section>
			</div>
		</div>
	);
}

/**
 * The count, the filter chips, the medians, the table or the cards, and the
 * company preview. `rows` is `null` while the data loads. With no row to
 * show, one line says that no company files now. The component stays
 * mounted, so the sort survives a trip through that line.
 */
function ScreenerResults({
	rows,
	filters,
	onFiltersChange,
	pageSize,
}: {
	rows: readonly ScreenerRow[] | null;
	pageSize: number;
	filters: FilterState;
	onFiltersChange: (update: (previous: FilterState) => FilterState) => void;
}) {
	const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
	const [selectedCik, setSelectedCik] = useState<string | null>(null);
	const [previewOpen, setPreviewOpen] = useState(false);
	// The step belongs to one set of rows, one search, and one sort. A change
	// of any stores the first `pageSize` results again, so a sort that returns
	// to an earlier value cannot bring an old step back, and a keystroke never
	// redraws more.
	const [step, setStep] = useState({
		count: pageSize,
		rows,
		filters,
		sortConfig,
	});
	const stepMatches =
		step.rows === rows &&
		step.filters === filters &&
		step.sortConfig === sortConfig;
	if (!stepMatches) {
		setStep({ count: pageSize, rows, filters, sortConfig });
	}
	const shownCount = stepMatches ? step.count : pageSize;
	const lists = useRef<HTMLDivElement>(null);
	const { scopeRef, removing } = useFocusAfterRemove<HTMLDivElement>();
	// A new object per press, so each press focuses even at the same index.
	const [focusRequest, setFocusRequest] = useState<{ index: number } | null>(
		null,
	);

	const universe = rows ?? NO_ROWS;
	const results = useMemo(() => {
		const filtered = filterRows(universe, filters);
		return sortConfig
			? sortRows(filtered, sortConfig.field, sortConfig.direction)
			: filtered;
	}, [universe, filters, sortConfig]);

	const shown = results.slice(0, shownCount);
	const hiddenCount = results.length - shown.length;
	const chips = describeActiveFilters(filters);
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

	// After "Show more", focus moves to the first new row, because the button
	// unmounts once every result shows. The table and the cards both render,
	// and a row of the hidden layout cannot take focus, so the loop tries the
	// row at `index` in each layout.
	useEffect(() => {
		if (focusRequest === null || lists.current === null) return;
		const { index } = focusRequest;
		const layouts = [
			lists.current.querySelector("table"),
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

	if (rows !== null && rows.length === 0) {
		return (
			<p className="py-12 text-lg text-muted-foreground">
				None of these companies still files with the SEC.
			</p>
		);
	}

	return (
		// `contents` keeps the layout of the parent. The wrapper only gives the
		// chips and the controls after them one scope for the focus after a removal.
		<div ref={scopeRef} className="contents">
			<div className="flex flex-wrap items-center gap-3">
				{rows === null ? null : (
					<p aria-live="polite" className="text-lg">
						<span className="font-monospace font-medium">{results.length}</span>{" "}
						<span className="text-muted-foreground">
							of {rows.length} companies
						</span>
					</p>
				)}
				{chips.map((chip, index) => (
					<FilterChip
						key={chip.field}
						label={chip.label}
						value={chip.value}
						onRemove={() => {
							removing(index);
							onFiltersChange((previous) => ({
								...previous,
								[chip.field]: EMPTY_FILTERS[chip.field],
							}));
						}}
					/>
				))}
				<div className="ml-auto flex items-center gap-2">
					<MobileSortSelect
						sortConfig={sortConfig}
						onSortChange={setSortConfig}
					/>
				</div>
			</div>

			{rows === null ? null : (
				<ScreenerSummary matched={results} universe={rows} />
			)}

			<div ref={lists} className="flex flex-col gap-4">
				<ScreenerTable
					className="hidden md:block"
					rows={shown}
					loading={rows === null}
					sortConfig={sortConfig}
					onSort={(field) =>
						setSortConfig((previous) => nextSortConfig(previous, field))
					}
					selectedCik={previewOpen ? selectedCik : null}
					onSelect={selectRow}
				/>

				<div className="md:hidden">
					{rows === null ? (
						<div aria-busy="true" className="flex justify-center py-16">
							<BrandLoader label="Loading companies" />
						</div>
					) : results.length === 0 ? (
						<p className="py-12 text-center text-lg text-muted-foreground">
							{NO_MATCHES}
						</p>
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

			<p className="text-base text-muted-foreground">
				Amounts are in the currency that each company reports in.
			</p>

			<CompanyPreview
				row={selectedRow}
				hasCompanyPage={hasCompanyPage}
				filters={filters}
				open={previewOpen}
				onOpenChange={setPreviewOpen}
			/>
		</div>
	);
}

/** A stable id for a sort, used as the menu value. */
function sortId(sort: SortConfig | null): string {
	return sort ? `${sort.field}:${sort.direction}` : "default";
}

/** Names a sort that the menu does not list, such as one set from a header. */
function describeSort({ field, direction }: SortConfig): string {
	const column = NUMBER_COLUMNS.find((candidate) => candidate.field === field);
	const name = column?.label ?? field;
	return `${name}, ${direction === "asc" ? "lowest first" : "highest first"}`;
}

/**
 * The sort menu for the card list. The table headers sort on wider screens.
 * A sort set from a header that the menu does not list shows as its own
 * option, so the menu never claims the default order for a sorted list.
 */
function MobileSortSelect({
	sortConfig,
	onSortChange,
}: {
	sortConfig: SortConfig | null;
	onSortChange: (sort: SortConfig | null) => void;
}) {
	const listed = MOBILE_SORTS.some(
		(option) => sortId(option.sort) === sortId(sortConfig),
	);
	const options =
		listed || !sortConfig
			? MOBILE_SORTS
			: [
					...MOBILE_SORTS,
					{ label: describeSort(sortConfig), sort: sortConfig },
				];

	return (
		<Select
			value={sortId(sortConfig)}
			onValueChange={(value) =>
				onSortChange(
					options.find((option) => sortId(option.sort) === value)?.sort ?? null,
				)
			}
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
