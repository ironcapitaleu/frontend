import { useEffect, useState } from "react";
import { useLocation } from "react-router";

import { useCompanyFile } from "../hooks/useCompanyFile";
import { useCompanyList } from "../hooks/useCompanyList";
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
 * the name, and the company file, which says what a title can name. At the first
 * address, the list loads after the company file, so it takes no time from the page. Until both load,
 * the head that the host wrote for this address stays, because it already names the company and
 * its figures. If one of them fails, that head stays too.
 */
export function DocumentHead() {
	const { pathname } = useLocation();
	// The head of the host is gone once the visitor leaves the first address.
	const [servedPath, setServedPath] = useState<string | null>(pathname);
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
			isServedPath={pathname === servedPath}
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
	isServedPath,
}: {
	ticker: Ticker;
	segment: string | undefined;
	/** Whether the visitor never left the address that the host answered, so the HTML can hold its head. */
	isServedPath: boolean;
}) {
	const symbol = ticker.value;
	const company = useCompanyFile(ticker);
	// The list is large, and the head of the host names the company at the first address.
	const { state: list } = useCompanyList({
		isNeeded: !isServedPath || company.status !== "loading",
	});
	const listings = list.status === "loaded" ? list.listings : null;
	const file = company.status === "loaded" ? company.file : null;

	useEffect(() => {
		const isComplete = listings !== null && file !== null;
		if (!isComplete && isServedPath && hasServedHead()) return;
		applyPageHead(companyHead(symbol, segment, listings, file));
	}, [symbol, segment, listings, file, isServedPath]);
	return null;
}

/**
 * Whether the document still has the head of the host. The host writes the title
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
