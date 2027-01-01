import type * as React from "react";

import { ChartImage } from "@/components/company/ChartImage";
import { SaveImageButton } from "@/components/company/SaveImageButton";
import { useValueOriginSource } from "@/contexts/CompanySourceContext";
import { CANONICAL_ORIGIN } from "@/lib/head/pageHead";
import type {
	CompanyFile,
	CompanyOrigins,
} from "../../../lib/company/companyFile";
import { NO_ORIGINS } from "../../../lib/company/parseCompanyFile";
import { pageSymbol, pageTicker } from "../../../lib/company/search";
import {
	type DrawnSource,
	sourceLines,
} from "../../../lib/company/sourceLines";
import {
	COMPANY_TABS,
	type PeriodView,
	statementPage,
	tabPath,
} from "../../../lib/company/tabs";
import type { StatementKey, TabKey } from "../../../lib/company/types";
import { fileSlug } from "../../../lib/saveFile";

/** Props for {@link SaveChartButton}. */
export interface SaveChartButtonProps {
	file: CompanyFile;
	/** The tab that holds the chart. The foot of the picture names its address. */
	tab: TabKey;
	/** The statement that holds the chart, on the Financials tab. The address in the picture opens it. */
	statement?: StatementKey;
	/** The view of the Annual / Quarterly switch that the chart follows. Leave it out on a tab without the switch. */
	view?: PeriodView;
	/** The title of the picture. The name of the file follows it. */
	title: string;
	/** Names the periods and the unit. */
	caption: string;
	/** The period or the range that the reader chose, such as `FY2026`. The name of the file ends in it, so each choice keeps its own file. */
	period?: string;
	/** What a reader of the picture must know about the values, such as the stock splits or an amount without room in the chart. */
	note?: string | null;
	/** The chart with its legend, without a control. */
	chart: React.ReactNode;
	/**
	 * What each drawn value rests on. A function reads it from the origins that are
	 * `known`. Pass a list for a chart whose filings the page does not know.
	 */
	sources:
		| readonly DrawnSource[]
		| ((known: CompanyOrigins) => readonly DrawnSource[]);
}

/**
 * The "Save as image" button of a chart of the company page. A click saves the
 * chart as a `ChartImage`. If `sources` is a function, the click loads the filed
 * facts first. If they do not load, the image still names the SEC filings, but
 * counts none.
 */
export function SaveChartButton({
	file,
	tab,
	statement,
	view = "annual",
	title,
	caption,
	period = "",
	note = null,
	chart,
	sources,
}: SaveChartButtonProps) {
	const origins = useValueOriginSource();
	const image = async () => {
		const drawn =
			typeof sources === "function"
				? sources(await origins.origins(file).catch(() => NO_ORIGINS))
				: sources;
		return (
			<ChartImage
				company={file.company.name}
				ticker={pageTicker(file.company)}
				title={title}
				caption={caption}
				note={note}
				chart={chart}
				lines={sourceLines(
					drawn,
					file.filings,
					tabAddress(file, tab, view, statement),
				)}
			/>
		);
	};
	return (
		<SaveImageButton
			image={image}
			fileName={`${pageSymbol(file.company)}-${fileSlug(`${title} ${period}`)}${view === "quarterly" ? "-quarterly" : ""}.png`}
		/>
	);
}

/** Returns the address of a tab as a saved chart writes it, such as `arkadic.com/companies/AAPL/segments`. */
function tabAddress(
	{ company }: CompanyFile,
	tabKey: TabKey,
	view: PeriodView,
	statement?: StatementKey,
): string {
	const { host } = new URL(CANONICAL_ORIGIN);
	const tab =
		statement === undefined
			? (COMPANY_TABS.find(({ key }) => key === tabKey) ?? COMPANY_TABS[0])
			: statementPage(statement);
	return `${host}${tabPath(pageSymbol(company), tab, view)}`;
}
