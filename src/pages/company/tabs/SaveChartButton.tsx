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
import {
	companyPath,
	pageSymbol,
	pageTicker,
} from "../../../lib/company/search";
import { COMPANY_TABS } from "../../../lib/company/tabs";
import type { TabKey } from "../../../lib/company/types";
import { type DrawnSource, sourceLines } from "./sourceLines";

/** Props for {@link SaveChartButton}. */
export interface SaveChartButtonProps {
	file: CompanyFile;
	/** The tab that holds the chart. The foot of the picture names its address. */
	tab: TabKey;
	/** The title of the picture. The name of the file follows it. */
	title: string;
	/** Names the periods and the unit. */
	caption: string;
	/** What the values rest on, such as the stock splits. */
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
	title,
	caption,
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
				lines={sourceLines(drawn, file.filings, tabAddress(file, tab))}
			/>
		);
	};
	return (
		<SaveImageButton
			image={image}
			fileName={`${pageSymbol(file.company)}-${fileSlug(title)}.png`}
		/>
	);
}

/** Writes `title` as a part of a file name, such as `revenue-by-segment`. */
function fileSlug(title: string): string {
	return title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

/** Returns the address of a tab as a saved chart writes it, such as `arkadic.com/companies/AAPL/segments`. */
function tabAddress({ company }: CompanyFile, tab: TabKey): string {
	const { host } = new URL(CANONICAL_ORIGIN);
	const segment = COMPANY_TABS.find(({ key }) => key === tab)?.segment ?? null;
	const path = companyPath(company);
	return `${host}${path}${segment === null ? "" : `/${segment}`}`;
}
