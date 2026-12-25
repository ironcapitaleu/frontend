import { useEffect, useState } from "react";
import { useLocation } from "react-router";

import { useCompanyList } from "../hooks/useCompanyList";
import { applyPageHead } from "../lib/head/applyPageHead";
import { companyAddress, companyHead, pageHead } from "../lib/head/pageHead";

/**
 * Keeps the title, the description, the canonical link, and the robots rule of
 * the document in step with the address. It renders nothing.
 *
 * It stands once in the frame of the page and reads the address of the
 * visitor. While the mark travels, two pages are on the screen, so a page
 * cannot set its own title without a conflict.
 *
 * Only a company address loads the list of companies, which holds the name.
 * The page of a valid address needs the same list, so this costs no request
 * there. Until the list loads, the head that the host wrote for the first
 * address stays, because it already names the company.
 * If the list fails, that head stays too.
 */
export function DocumentHead() {
	const { pathname } = useLocation();
	const [servedPath] = useState(pathname);
	const company = companyAddress(pathname);

	return company === null ? (
		<FixedHead pathname={pathname} />
	) : (
		<CompanyHead
			symbol={company.symbol}
			segment={company.segment}
			isServedPath={pathname === servedPath}
		/>
	);
}

function FixedHead({ pathname }: { pathname: string }) {
	useEffect(() => applyPageHead(pageHead(pathname)), [pathname]);
	return null;
}

function CompanyHead({
	symbol,
	segment,
	isServedPath,
}: {
	symbol: string;
	segment: string | undefined;
	/** Whether the host answered this address, so the HTML can hold its head. */
	isServedPath: boolean;
}) {
	const { state } = useCompanyList();
	const listings = state.status === "loaded" ? state.listings : null;

	useEffect(() => {
		if (listings === null && isServedPath && hasServedHead()) return;
		applyPageHead(companyHead(symbol, segment, listings));
	}, [symbol, segment, listings, isServedPath]);
	return null;
}

/**
 * Whether the document still has the head of the host. The host writes the title
 * of the company into `og:title`, and `index.html` holds only the name of the site.
 * `document.title` collapses spaces, so the comparison does too.
 */
function hasServedHead(): boolean {
	const served = document.head
		.querySelector('meta[property="og:title"]')
		?.getAttribute("content");
	if (served === "Arkadic") return false;
	return served?.replace(/[\t\n\f\r ]+/g, " ").trim() === document.title;
}
