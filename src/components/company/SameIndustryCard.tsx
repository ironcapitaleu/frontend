import * as React from "react";
import { Link } from "react-router";

import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
} from "@/components/ui/card";
import type { IndustryCompany } from "@/lib/company/companyFile";
import { CardHeading } from "./ChartCard";

/** Props for {@link SameIndustryCard}. */
interface SameIndustryCardProps extends React.ComponentProps<"div"> {
	/** The number of the card, such as `1.9`. */
	number: string;
	/** The SIC code that the companies share. */
	sic: string | null;
	/** The companies to link to. */
	companies: readonly IndustryCompany[];
}

/**
 * The card with links to a few companies of the same industry (DESIGN.md §8 "Overview"). Each link
 * is one row with the ticker and the name. The rows fill three columns on a desktop, two on a tablet,
 * and one on a phone. Without a company, the card renders nothing.
 */
function SameIndustryCard({
	number,
	sic,
	companies,
	...props
}: SameIndustryCardProps) {
	const titleId = React.useId();
	if (companies.length === 0) {
		return null;
	}
	return (
		<Card role="region" aria-labelledby={titleId} {...props}>
			<CardHeader>
				<CardHeading
					id={titleId}
					number={number}
					title="Companies in the Same Industry"
				/>
				<CardDescription>
					Each files with the SEC under the SIC code {sic}
				</CardDescription>
			</CardHeader>
			<CardContent>
				<ul className="m-0 grid list-none grid-cols-1 gap-x-10 p-0 md:grid-cols-2 lg:grid-cols-3">
					{companies.map(({ ticker, name }) => (
						<li key={ticker} className="border-b border-border">
							<Link
								to={`/companies/${ticker}`}
								className="group flex min-h-12 items-center gap-4 py-2 text-sm"
							>
								<span className="w-16 shrink-0 font-monospace font-medium">
									{ticker}
								</span>
								<span className="min-w-0 text-muted-foreground underline-offset-4 group-hover:text-foreground group-hover:underline">
									{name}
								</span>
							</Link>
						</li>
					))}
				</ul>
			</CardContent>
		</Card>
	);
}

export { SameIndustryCard, type SameIndustryCardProps };
