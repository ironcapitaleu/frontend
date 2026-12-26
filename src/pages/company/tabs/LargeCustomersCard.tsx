import * as React from "react";

import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { CardNote } from "../../../components/company/ChartCard";
import { CompanyCard } from "../../../components/company/CompanyCard";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { CustomerSharesTable } from "./CustomerSharesTable";
import {
	type LargeCustomersCardData,
	largeCustomersCard,
} from "./largeCustomers";

/** The note under card 3.6. */
export const LARGE_CUSTOMERS_NOTE =
	"A company does not have to name its customers. A name such as Customer A is from the filing, and it can stand for another customer in another year. Shares can overlap, so the card gives no sum.";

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

/** The card with its data. */
function CustomersCard({
	card: { years, year, rows, ended },
	onYearChange,
}: {
	card: LargeCustomersCardData;
	onYearChange: (endsOn: string) => void;
}) {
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
							className="btn-tactile font-monospace max-md:data-[size=default]:h-11"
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
			<CustomerSharesTable
				label={`Large customers in ${year.label}`}
				nameHead="Customer"
				rows={rows}
			/>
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
