import { useEffect, useState } from "react";
import { useLocation } from "react-router";

import { useCompanyFile } from "../hooks/useCompanyFile";
import { useCompanyList } from "../hooks/useCompanyList";
import type { CompanyFile } from "../lib/company/companyFile";
import { findTab } from "../lib/company/tabs";
import { Ticker } from "../lib/domain/ticker";
import { applyPageHead } from "../lib/head/applyPageHead";
import {
	companyAddress,
	companyHead,
	type PageHead,
	pageHead,
} from "../lib/head/pageHead";

/**
 * Keeps the title, the description, the canonical link, and the robots rule of
 * the document in step with the address. It renders nothing.
 *
 * It stands once in the frame of the page and reads the address of the
 * visitor. While the mark travels, two pages are on the screen, so a page
 * cannot set its own title without a conflict.
 *
 * Only the address of a company tab loads the list of companies, which holds
 * the name, and the company file, which says what a title can name. At the first address, the head
 * that the host wrote stays, because it already names the company and its figures. After that, the
 * company file names the company. The list is large, so it loads only while no company file names the
 * symbol of the address.
 */
export function DocumentHead() {
	const { pathname } = useLocation();
	// The head of the host is gone once the visitor leaves the first address.
	const [servedPath, setServedPath] = useState(() =>
		hasServedHead() ? pathname : null,
	);
	if (servedPath !== null && servedPath !== pathname) setServedPath(null);
	const company = companyAddress(pathname);
	if (company === null) {
		return <FixedHead head={pageHead(pathname)} />;
	}
	const ticker = Ticker.tryParse(company.symbol);
	return ticker === null || findTab(company.segment) === null ? (
		<FixedHead
			head={companyHead(company.symbol, company.segment, null, null)}
		/>
	) : (
		<CompanyHead
			ticker={ticker}
			segment={company.segment}
			hasHeadOfHost={pathname === servedPath}
		/>
	);
}

/** Writes a head that follows from the address alone. */
function FixedHead({ head }: { head: PageHead }) {
	useEffect(() => applyPageHead(head), [head]);
	return null;
}

function CompanyHead({
	ticker,
	segment,
	hasHeadOfHost,
}: {
	ticker: Ticker;
	segment: string | undefined;
	/** Whether the document still has the head that the host wrote for this address. */
	hasHeadOfHost: boolean;
}) {
	const symbol = ticker.value;
	const company = useCompanyFile(ticker);
	const file = company.status === "loaded" ? company.file : null;
	const filed = file !== null && isNamedBy(file, symbol) ? file.company : null;
	const { state: list } = useCompanyList({
		isNeeded: !hasHeadOfHost && filed === null,
	});
	const listed = list.status === "loaded" ? list.listings : null;

	useEffect(() => {
		if (hasHeadOfHost) return;
		const listings = filed === null ? listed : [filed];
		applyPageHead(companyHead(symbol, segment, listings, file));
	}, [symbol, segment, filed, listed, file, hasHeadOfHost]);
	return null;
}

/** Whether `file` holds `symbol` as the CIK or as a ticker of its company. */
function isNamedBy({ company }: CompanyFile, symbol: string): boolean {
	return company.cik === symbol || company.tickers.includes(symbol);
}

/**
 * Whether the document has the head of the host. The host writes the title
 * of the company into `og:title`, and `app.html` holds only the name of the site.
 * `document.title` collapses spaces, so the comparison does too.
 */
function hasServedHead(): boolean {
	const served = document.head
		.querySelector('meta[property="og:title"]')
		?.getAttribute("content");
	if (served === "Arkadic") return false;
	return served?.replace(/[\t\n\f\r ]+/g, " ").trim() === document.title;
}
