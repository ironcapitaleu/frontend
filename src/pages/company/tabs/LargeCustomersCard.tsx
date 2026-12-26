import * as React from "react";
import { Link } from "react-router";

import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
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
import { CardNote } from "../../../components/company/ChartCard";
import { CompanyCard } from "../../../components/company/CompanyCard";
import {
	FIXED_ROW_FILL_COLUMN,
	WRAPPED_ROW_LABEL,
} from "../../../components/company/format";
import type { CompanyFile } from "../../../lib/company/companyFile";
import {
	type LargeCustomersCardData,
	largeCustomersCard,
} from "./largeCustomers";

/** The note under card 3.6. */
export const LARGE_CUSTOMERS_NOTE =
	"A company does not have to name its customers. A name such as Customer A is from the filing, and it can stand for another customer in another year. Shares can overlap, so the card gives no sum.";

/** The cap of a name on a phone. It leaves room for both other columns at 390 px. */
const NAME_WIDTH = "max-sm:max-w-[172px]";

/** A link with a 44 px tap target on a phone, the size of the text from 768 px. */
const LINK =
	"inline-flex min-h-11 items-center gap-1 text-primary underline underline-offset-4 md:min-h-0";

/**
 * Card 3.6 (DESIGN.md §8 "Segments"): the large customers of one fiscal year, each with its share of
 * the total revenue and the annual report that names it. A picker lists the other years, newest
 * first. A customer that is a listed company links to its page. A company without a large customer
 * in its file gets no card.
 */
export function LargeCustomersCard({ file }: { file: CompanyFile }) {
	const [chosen, setChosen] = React.useState<string | null>(null);
	const card = React.useMemo(
		() => largeCustomersCard(file, chosen),
		[file, chosen],
	);
	return card && <CustomersCard card={card} onYearChange={setChosen} />;
}

/** The card with its data. It finds each customer in the list of companies, which the page already holds. */
function CustomersCard({
	card: { years, year, rows, ended },
	onYearChange,
}: {
	card: LargeCustomersCardData;
	onYearChange: (endsOn: string) => void;
}) {
	const { state } = useCompanyList();
	const listings = state.status === "loaded" ? state.listings : [];
	return (
		<CompanyCard
			tab="segments"
			position={6}
			title="Large Customers"
			caption={`${year.label} · share of the total revenue, as filed`}
			span={2}
			className="min-w-0"
			actions={
				years.length > 1 && (
					<Select
						value={year.endsOn}
						onValueChange={(next) => onYearChange(String(next))}
					>
						<SelectTrigger
							aria-label="Fiscal year of the customers"
							className="btn-tactile font-monospace max-md:h-11"
						>
							<SelectValue>{() => year.label}</SelectValue>
						</SelectTrigger>
						<SelectContent>
							{years.map(({ endsOn, label }) => (
								<SelectItem key={endsOn} value={endsOn}>
									{label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				)
			}
		>
			<Table aria-label={`Large customers in ${year.label}`}>
				<TableHeader>
					<TableRow>
						<TableHead scope="col" className={FIXED_ROW_FILL_COLUMN}>
							Customer
						</TableHead>
						<TableHead scope="col" className="text-right">
							Share
						</TableHead>
						<TableHead scope="col" className="text-right">
							Annual report
						</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.map((row) => (
						<TableRow key={row.key}>
							<TableHead
								scope="row"
								className={cn(FIXED_ROW_FILL_COLUMN, "font-normal")}
							>
								<span className={cn(WRAPPED_ROW_LABEL, NAME_WIDTH)}>
									<CustomerName
										name={row.name}
										listing={listings.find(
											({ cik }) => cik === row.customerCik,
										)}
									/>
								</span>
							</TableHead>
							<TableCell className="text-right font-monospace">
								{row.share}
							</TableCell>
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
										Report
										<span aria-hidden="true">↗</span>
										<span className="sr-only">
											{` ${row.accessionNumber}, opens SEC EDGAR`}
										</span>
									</a>
								)}
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
			<div className="mt-4">
				<CardNote
					note={
						ended === null
							? LARGE_CUSTOMERS_NOTE
							: `${ended} ${LARGE_CUSTOMERS_NOTE}`
					}
				/>
			</div>
		</CompanyCard>
	);
}

/** The name of a customer. It links to the page of `listing`, and without a listing it stays text. */
function CustomerName({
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
