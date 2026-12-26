import * as React from "react";

import { CardNote } from "../../../components/company/ChartCard";
import { CompanyCard } from "../../../components/company/CompanyCard";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { CustomerSharesTable } from "./CustomerSharesTable";
import { dependentCompaniesCard } from "./dependentCompanies";

/** The title of card 3.7, without its number. */
const TITLE = "Companies That Name It as a Large Customer";

/** The note under card 3.7. */
export const DEPENDENT_COMPANIES_NOTE =
	"Each share is from the latest annual report of the company in the row. A company does not have to name its customers, so the real number can be higher.";

/**
 * Card 3.7 (DESIGN.md §8 "Segments"): the companies that name this company as a large customer, each
 * with the share of its total revenue and its annual report. The company file holds the 10 largest
 * shares and the count of all of them. A company that no other one names gets no card.
 */
export function DependentCompaniesCard({ file }: { file: CompanyFile }) {
	const card = React.useMemo(() => dependentCompaniesCard(file), [file]);
	if (card === null) return null;
	return (
		<CompanyCard
			tab="segments"
			position={7}
			title={TITLE}
			caption={card.caption}
			span={2}
			className="min-w-0"
		>
			<CustomerSharesTable label={TITLE} nameHead="Company" rows={card.rows} />
			<div className="mt-4">
				<CardNote note={DEPENDENT_COMPANIES_NOTE} />
			</div>
		</CompanyCard>
	);
}
