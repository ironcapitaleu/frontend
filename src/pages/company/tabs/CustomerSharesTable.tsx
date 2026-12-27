import { Link } from "react-router";

import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { useCompanyList } from "@/hooks/useCompanyList";
import { companyPath } from "@/lib/company/search";
import type { FiledListing } from "@/lib/company/source";
import { cn } from "@/lib/utils";
import {
	FIXED_ROW_FILL_COLUMN,
	WRAPPED_ROW_LABEL,
} from "../../../components/company/format";
import type { CustomerShareRow } from "./largeCustomers";

/** The cap of a name on a phone. It leaves room for both other columns at 390 px. */
const NAME_WIDTH = "max-sm:max-w-[172px]";

/** A link with a 44 px tap target on a phone, the size of the text from 768 px. */
const LINK =
	"inline-flex min-h-11 items-center gap-1 text-primary underline underline-offset-4 md:min-h-0";

/**
 * The table of cards 3.6 and 3.7: a company per row, a share of revenue, and the annual report that
 * holds the share. The name links to the page of the company if the list of companies holds its CIK.
 * Any other name stays text. `groups` follow under a row of their own that says so.
 */
export function CustomerSharesTable({
	label,
	nameHead,
	rows,
	groups = [],
}: {
	/** The name of the table for a screen reader. */
	label: string;
	/** The head of the first column, such as `Customer`. */
	nameHead: string;
	rows: readonly CustomerShareRow[];
	/** Rows that each stand for several customers, such as `Ten Largest Customers`. */
	groups?: readonly CustomerShareRow[];
}) {
	const { state } = useCompanyList();
	const listings = state.status === "loaded" ? state.listings : [];
	const toRow = (row: CustomerShareRow) => (
		<ShareRow
			key={row.key}
			row={row}
			listing={listings.find(({ cik }) => cik === row.cik)}
		/>
	);
	return (
		<Table aria-label={label}>
			<TableHeader>
				<TableRow>
					<TableHead scope="col" className={FIXED_ROW_FILL_COLUMN}>
						{nameHead}
					</TableHead>
					<TableHead scope="col" className="text-right">
						Share
					</TableHead>
					<TableHead scope="col" className="text-right">
						Annual report
					</TableHead>
				</TableRow>
			</TableHeader>
			{rows.length > 0 && <TableBody>{rows.map(toRow)}</TableBody>}
			{groups.length > 0 && (
				<TableBody>
					<TableRow>
						<TableHead scope="rowgroup" colSpan={3}>
							Groups of customers
						</TableHead>
					</TableRow>
					{groups.map(toRow)}
				</TableBody>
			)}
		</Table>
	);
}

/** One row of the table. The name links to the page of `listing`. */
function ShareRow({
	row,
	listing,
}: {
	row: CustomerShareRow;
	listing?: FiledListing;
}) {
	return (
		<TableRow>
			<TableHead
				scope="row"
				className={cn(FIXED_ROW_FILL_COLUMN, "font-normal")}
			>
				<span className={cn(WRAPPED_ROW_LABEL, NAME_WIDTH)}>
					<CompanyName name={row.name} listing={listing} />
				</span>
			</TableHead>
			<TableCell className="text-right font-monospace">{row.share}</TableCell>
			<TableCell className="text-right font-monospace">
				{row.edgarUrl === null ? (
					row.accessionNumber
				) : (
					<a
						href={row.edgarUrl}
						target="_blank"
						rel="noreferrer"
						className={LINK}
					>
						{row.report}
						<span aria-hidden="true">↗</span>
						<span className="sr-only">
							{` ${row.accessionNumber}, opens SEC EDGAR`}
						</span>
					</a>
				)}
			</TableCell>
		</TableRow>
	);
}

/** The name of a company. It links to the page of `listing`, and without a listing it stays text. */
function CompanyName({
	name,
	listing,
}: {
	name: string;
	listing?: FiledListing;
}) {
	return listing === undefined ? (
		name
	) : (
		<Link to={companyPath(listing)} className={LINK}>
			{name}
		</Link>
	);
}
