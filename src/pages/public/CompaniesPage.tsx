import { type MouseEvent, useMemo } from "react";
import { Link } from "react-router";

import { BrandLoader } from "@/components/ui/brand-loader";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Container, Section } from "@/components/ui/section";
import { Text } from "@/components/ui/text";
import { useCompanyList } from "@/hooks/useCompanyList";
import { scrollToPart, useScrollToHash } from "@/hooks/useScrollToHash";
import { type LetterGroup, letterGroups } from "@/lib/company/letterGroups";
import { companyPath } from "@/lib/company/search";
import type { CompanyListing } from "@/lib/company/source";

/** The `id` of the row of letters. */
const LETTERS_ID = "letters";

/** The props of {@link CompaniesPage}. */
export interface CompaniesPageProps {
	/** The companies to show at once. The build passes them, because it cannot wait for a file. Without them, the page loads its file. */
	listings?: readonly CompanyListing[];
}

/**
 * The page with a link to each active company that has a ticker, from A to Z (DESIGN.md §10). It shows
 * the ticker and the name, and no figure. A row of letters leads to the section of each letter.
 */
function CompaniesPage({ listings }: CompaniesPageProps) {
	return (
		<>
			<Section spacing="lg" divider="bottom">
				<Container width="wide" className="flex flex-col gap-4">
					<Heading level={1} variant="page" className="text-balance">
						Companies from A to Z
					</Heading>
					<Text className="max-w-[65ch] text-left">
						Each active company that has a ticker and files reports with the
						SEC.
					</Text>
				</Container>
			</Section>
			<Section>
				<Container width="wide">
					{listings === undefined ? (
						<LoadedCompanies />
					) : (
						<CompanyIndex listings={listings} />
					)}
				</Container>
			</Section>
		</>
	);
}

/** The index from the file of the page, with a loader before it and a "Retry" button after a failure. */
function LoadedCompanies() {
	const { state, retry } = useCompanyList({
		afterTravel: true,
		listedOnly: true,
	});

	if (state.status === "loading") {
		return (
			<div aria-busy="true" className="flex h-72 items-center justify-center">
				<BrandLoader label="Loading the list of companies" />
			</div>
		);
	}
	if (state.status === "failed") {
		return (
			<div className="flex flex-col items-start gap-4">
				<Text>The list of companies did not load.</Text>
				<Button variant="outline" className="btn-tactile" onClick={retry}>
					Retry
				</Button>
			</div>
		);
	}
	return <CompanyIndex listings={state.listings} />;
}

/** The row of letters, and one section for each. */
function CompanyIndex({ listings }: { listings: readonly CompanyListing[] }) {
	const groups = useMemo(() => letterGroups(listings), [listings]);
	useScrollToHash();

	return (
		<div className="flex flex-col gap-12">
			<nav id={LETTERS_ID} tabIndex={-1} aria-label="Letters">
				<ul className="m-0 flex list-none flex-wrap gap-1 p-0">
					{groups.map(({ id, label }) => (
						<li key={id}>
							<Link
								to={{ hash: id }}
								onClick={(event) => jumpTo(event, id)}
								className="flex h-11 min-w-11 items-center justify-center border border-border px-2 font-medium hover:border-foreground"
							>
								{label}
							</Link>
						</li>
					))}
				</ul>
			</nav>
			{groups.map((group) => (
				<LetterSection key={group.id} {...group} />
			))}
		</div>
	);
}

/**
 * Leads a plain press on a link to the part of the page with this `id`, and keeps the `#` out of the
 * address. With a `#` there, the browser and `useScrollToHash` both return to that part after Back,
 * and not to the place that the visitor left. A press that opens a new tab follows the link.
 */
function jumpTo(event: MouseEvent, id: string) {
	if (event.metaKey || event.ctrlKey || event.shiftKey) return;
	event.preventDefault();
	scrollToPart(id);
}

function LetterSection({ id, label, listings }: LetterGroup) {
	return (
		<section aria-labelledby={id}>
			<div className="flex items-center justify-between border-b-2 border-foreground">
				<Heading id={id} tabIndex={-1}>
					{label}
				</Heading>
				<Link
					to={{ hash: LETTERS_ID }}
					onClick={(event) => jumpTo(event, LETTERS_ID)}
					className="flex min-h-11 items-center text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
				>
					All letters
				</Link>
			</div>
			{/* The list styles its rows, because a class on each of 5,000 rows makes the HTML of the page much larger. */}
			<ul className="m-0 grid list-none grid-cols-1 gap-x-10 p-0 text-sm sm:grid-cols-2 lg:grid-cols-3 [&_a]:flex [&_a]:min-h-11 [&_a]:items-center [&_a]:gap-4 [&_a]:py-2 [&_a]:underline-offset-4 [&_a:hover]:underline [&_b]:w-16 [&_b]:shrink-0 [&_b]:font-monospace [&_b]:font-medium [&_li]:border-b [&_li]:border-border">
				{listings.map((listing) => (
					<li key={listing.cik}>
						<Link to={companyPath(listing)} discover="none">
							<b>{listing.tickers[0]}</b> {listing.name}
						</Link>
					</li>
				))}
			</ul>
		</section>
	);
}

export default CompaniesPage;
