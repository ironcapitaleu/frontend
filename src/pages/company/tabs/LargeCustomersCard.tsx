import * as React from "react";

import { cn } from "../../../lib/utils";
import { TALL_SELECT } from "../../../components/company/cardControls";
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
const LARGE_CUSTOMERS_NOTE =
	"A name such as Customer A is from the filing, and it can stand for another customer in another year. Shares can overlap, so the card gives no sum.";

/** What the "?" of card 3.6 opens. */
const EXPLAINER =
	"Customers that made up a large part of this company's revenue in the year, as stated in its annual report. Companies must report any customer with 10% or more, but not its name.";

/**
 * Card 3.6 (DESIGN.md §8 "Segments"): the large customers of one fiscal year, each with its share of
 * the total revenue and the annual report that names it. A picker lists the other years, newest
 * first. A customer that is a listed company links to its page. Groups of customers follow the single
 * customers. A company without a large customer in its file gets no card.
 */
export function LargeCustomersCard({
	file,
	position,
}: {
	file: CompanyFile;
	/** The card's place among the cards that the tab shows, from 1. */
	position: number;
}) {
	const [chosen, setChosen] = React.useState<string | null>(null);
	const card = React.useMemo(
		() => largeCustomersCard(file, chosen),
		[file, chosen],
	);
	return (
		card && (
			<CustomersCard card={card} position={position} onYearChange={setChosen} />
		)
	);
}

/** The card with its data. */
function CustomersCard({
	card: { years, year, rows, groups, ended },
	position,
	onYearChange,
}: {
	card: LargeCustomersCardData;
	position: number;
	onYearChange: (endsOn: string) => void;
}) {
	return (
		<CompanyCard
			tab="segments"
			position={position}
			title="Large Customers"
			caption={[year.label, "share of the total revenue, as filed", ended]
				.filter((part) => part !== null)
				.join(" · ")}
			explainer={EXPLAINER}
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
							className={cn("btn-tactile font-monospace", TALL_SELECT)}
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
				groups={groups}
			/>
			<div className="mt-4">
				<CardNote note={LARGE_CUSTOMERS_NOTE} />
			</div>
		</CompanyCard>
	);
}
