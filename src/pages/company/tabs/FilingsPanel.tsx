import * as React from "react";

import {
	CompanyCard,
	CompanyCardGrid,
} from "../../../components/company/CompanyCard";
import { MISSING, MISSING_INK } from "../../../components/screener/format";
import { FilterChipToggle } from "../../../components/ui/filter-chip";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "../../../components/ui/table";
import { Text } from "../../../components/ui/text";
import type { ReportForm } from "../../../lib/company/companyFile";
import type { Nullable } from "../../../lib/company/types";
import { cn } from "../../../lib/utils";
import {
	type FilingRow,
	filingRows,
	formCounts,
	rowsOfForm,
} from "./filingsTable";
import type { TabPanelProps } from "./index";

/** The first column stays fixed below 1024 px and keeps the fill of its row. */
const FIRST_COLUMN = "max-lg:sticky max-lg:left-0 max-lg:z-10 bg-inherit";

/** A 44 px tap target on a phone, the size of the text from 768 px. */
const TAP_TARGET = "min-h-11 md:min-h-0";

/**
 * The panel of Filings (DESIGN.md §8 "Filings"): card 5.1 lists the 10-K and
 * 10-Q filings of the company file, newest first. A row of chips filters the
 * table by form. "All" shows every filing, and pressing the selected chip
 * again shows every filing too. Each accession number links to the filing
 * index on SEC EDGAR. On a phone, the chips scroll sideways in one row and the
 * table scrolls inside the card with the form column fixed.
 */
export function FilingsPanel({ file }: TabPanelProps) {
	const rows = React.useMemo(
		() => filingRows(file.company.cik, file.filings),
		[file],
	);
	const counts = React.useMemo(() => formCounts(rows), [rows]);
	const [selected, setSelected] = React.useState<Nullable<ReportForm>>(null);
	const shown = rowsOfForm(rows, selected);

	return (
		<CompanyCardGrid>
			<CompanyCard
				tab="filings"
				position={1}
				title="Filings We Read"
				caption={`10-K and 10-Q filings, newest first · ${rows.length} ${rows.length === 1 ? "filing" : "filings"}`}
				span={2}
				className="min-w-0"
			>
				{rows.length === 0 ? (
					<Text font="sans" className="text-left">
						The company file lists no 10-K or 10-Q filing.
					</Text>
				) : (
					<div className="flex flex-col gap-3">
						<fieldset
							aria-label="Filter by form"
							className="-ml-1 flex min-w-0 gap-1.5 overflow-x-auto p-1 md:flex-wrap md:overflow-visible"
						>
							<FilterChipToggle
								label="All"
								value={String(rows.length)}
								pressed={selected === null}
								onPressedChange={() => setSelected(null)}
								className={TAP_TARGET}
							/>
							{counts.map(({ form, count }) => (
								<FilterChipToggle
									key={form}
									label={form}
									value={String(count)}
									pressed={selected === form}
									onPressedChange={(pressed) =>
										setSelected(pressed ? form : null)
									}
									className={TAP_TARGET}
								/>
							))}
						</fieldset>
						<FilingsTable rows={shown} />
					</div>
				)}
			</CompanyCard>
		</CompanyCardGrid>
	);
}

/** The table of card 5.1: one row per filing, in the order of `rows`. */
function FilingsTable({ rows }: { rows: readonly FilingRow[] }) {
	return (
		<Table aria-label="Filings, newest first">
			<TableHeader>
				<TableRow>
					<TableHead scope="col" className={FIRST_COLUMN}>
						Form
					</TableHead>
					<TableHead scope="col" className="text-right">
						Fiscal period
					</TableHead>
					<TableHead scope="col" className="text-right">
						Period of report
					</TableHead>
					<TableHead scope="col" className="text-right">
						Filed
					</TableHead>
					<TableHead scope="col" className="text-right">
						Accession number, on EDGAR
					</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{rows.map((row) => (
					<TableRow key={row.accessionNumber} data-form={row.form}>
						<TableHead scope="row" className={cn(FIRST_COLUMN, "font-normal")}>
							{row.form}
						</TableHead>
						<TableCell className="text-right font-monospace">
							<OrMissing text={row.fiscalPeriod} />
						</TableCell>
						<TableCell className="text-right font-monospace">
							<OrMissing text={row.periodOfReport} />
						</TableCell>
						<TableCell className="text-right font-monospace">
							{row.filedOn}
						</TableCell>
						<TableCell className="text-right font-monospace">
							{row.edgarUrl === null ? (
								row.accessionNumber
							) : (
								<a
									href={row.edgarUrl}
									target="_blank"
									rel="noreferrer"
									className={cn(
										"inline-flex items-center gap-1 text-primary underline underline-offset-4",
										TAP_TARGET,
									)}
								>
									{row.accessionNumber}
									<span aria-hidden="true">↗</span>
									<span className="sr-only">, opens SEC EDGAR</span>
								</a>
							)}
						</TableCell>
					</TableRow>
				))}
			</TableBody>
		</Table>
	);
}

/** Writes `text`, or a dimmed `—` that a screen reader reads as "no value". */
function OrMissing({ text }: { text: Nullable<string> }) {
	if (text !== null) return text;
	return (
		<>
			<span aria-hidden="true" className={MISSING_INK}>
				{MISSING}
			</span>
			<span className="sr-only">no value</span>
		</>
	);
}
