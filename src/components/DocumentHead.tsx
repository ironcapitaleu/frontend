import { useEffect } from "react";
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
 * there.
 */
export function DocumentHead() {
	const { pathname } = useLocation();
	const company = companyAddress(pathname);

	return company === null ? (
		<FixedHead pathname={pathname} />
	) : (
		<CompanyHead symbol={company.symbol} segment={company.segment} />
	);
}

function FixedHead({ pathname }: { pathname: string }) {
	useEffect(() => applyPageHead(pageHead(pathname)), [pathname]);
	return null;
}

function CompanyHead({
	symbol,
	segment,
}: {
	symbol: string;
	segment: string | undefined;
}) {
	const { state } = useCompanyList();
	const listings = state.status === "loaded" ? state.listings : null;

	useEffect(
		() => applyPageHead(companyHead(symbol, segment, listings)),
		[symbol, segment, listings],
	);
	return null;
}
