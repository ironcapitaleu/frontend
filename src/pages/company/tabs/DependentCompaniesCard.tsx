import * as React from "react";

import { CardNote } from "../../../components/company/ChartCard";
import { CompanyCard } from "../../../components/company/CompanyCard";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { CustomerSharesTable } from "./CustomerSharesTable";
import { dependentCompaniesCard } from "./dependentCompanies";

/** What the "?" of card 3.7 opens. */
const EXPLAINER =
	"Other companies that name this company as a large customer in their annual report. The share is the part of their revenue that comes from it.";

/** The note under card 3.7. */
const DEPENDENT_COMPANIES_NOTE =
	"Each share is from the latest annual report of the company in the row. A company does not have to name its customers, so the real number can be higher.";

/**
 * Card 3.7 (DESIGN.md §8 "Segments"): the companies that name this company as a large customer, each
 * with the share of its total revenue and its annual report. The company file holds the 10 largest
 * shares and the count of all of them. A company that no other one names gets no card.
 */
export function DependentCompaniesCard({
	file,
	position,
}: {
	file: CompanyFile;
	/** The card's place among the cards that the tab shows, from 1. */
	position: number;
}) {
	const card = React.useMemo(() => dependentCompaniesCard(file), [file]);
	if (card === null) return null;
	const title = `Companies That Rely on ${file.company.name}`;
	return (
		<CompanyCard
			tab="segments"
			position={position}
			title={title}
			caption={card.caption}
			explainer={EXPLAINER}
			span={2}
			className="min-w-0"
		>
			<CustomerSharesTable label={title} nameHead="Company" rows={card.rows} />
			<div className="mt-4">
				<CardNote note={DEPENDENT_COMPANIES_NOTE} />
			</div>
		</CompanyCard>
	);
}
