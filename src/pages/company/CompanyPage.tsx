import type { ReactNode } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router";

import { CompanyMasthead } from "@/components/company/CompanyMasthead";
import { CompanyTabs } from "@/components/company/CompanyTabs";
import { PeriodSwitch } from "@/components/company/PeriodSwitch";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { BrandLoader } from "@/components/ui/brand-loader";
import { Text } from "@/components/ui/text";
import { useCompanyFile } from "../../hooks/useCompanyFile";
import type { CompanyFile } from "../../lib/company/companyFile";
import {
	type CompanyTab,
	findTab,
	PERIOD_PARAM,
	type PeriodView,
	parsePeriodView,
	tabPath,
} from "../../lib/company/tabs";
import { Ticker } from "../../lib/domain/ticker";
import { TAB_PANELS } from "./tabs";

/**
 * The company page at `/companies/:symbol` and `/companies/:symbol/:tab`.
 *
 * The page parses `:symbol` into a `Ticker` and `:tab` into one of the five
 * tabs of DESIGN.md §8. A symbol that is not a valid ticker shows the missing
 * state, the same state as a ticker that `companies.json` does not list. A
 * tab segment in another spelling, such as `Financials`, and the segment of a
 * tab that waits for data, such as `valuation`, redirect with `replace` to
 * the tab's own URL. Any other unknown tab shows the no-such-tab state.
 * Otherwise the page loads the company file through `useCompanyFile` and
 * shows the loading, missing, failed or loaded state.
 */
function CompanyPage() {
	const { symbol = "", tab: segment } = useParams();
	const [search] = useSearchParams();

	if (!Ticker.isValid(symbol)) {
		return <MissingCompanyState />;
	}
	const tab = findTab(segment);
	if (tab === null) {
		return <MissingTabState symbol={symbol} />;
	}
	const period = parsePeriodView(search);
	if ((segment ?? null) !== tab.segment) {
		return <Navigate to={tabPath(symbol, tab, period)} replace />;
	}
	return (
		<CompanyContent ticker={Ticker.parse(symbol)} tab={tab} period={period} />
	);
}

function CompanyContent({
	ticker,
	tab,
	period,
}: {
	ticker: Ticker;
	tab: CompanyTab;
	period: PeriodView;
}) {
	const state = useCompanyFile(ticker);

	switch (state.status) {
		case "loading":
			return (
				<div className="flex-1 flex items-center justify-center px-4">
					<BrandLoader label="Loading company" />
				</div>
			);
		case "missing":
			return <MissingCompanyState />;
		case "failed":
			return (
				<PageState title="The company data did not load.">
					Something went wrong on our side. Try again in a moment.
				</PageState>
			);
		case "loaded":
			return (
				<LoadedCompany
					ticker={ticker}
					tab={tab}
					period={period}
					file={state.file}
				/>
			);
	}
}

/**
 * The regions of a loaded company, top to bottom: the masthead, the tab
 * strip, and the panel of the tab. The panel places the switches of the tab
 * above its cards. A tab without the period switch passes the annual view
 * and no switch to its panel.
 */
function LoadedCompany({
	ticker,
	tab,
	period,
	file,
}: {
	ticker: Ticker;
	tab: CompanyTab;
	period: PeriodView;
	file: CompanyFile;
}) {
	const [, setSearch] = useSearchParams();
	const Panel = TAB_PANELS[tab.key];
	const view = tab.hasPeriodSwitch ? period : "annual";
	const changePeriod = (next: PeriodView) =>
		setSearch(next === "quarterly" ? { [PERIOD_PARAM]: next } : {});
	return (
		<div className="w-full max-w-6xl mx-auto px-4 py-10 flex flex-col gap-6">
			<div className="flex flex-col">
				<CompanyMasthead company={file.company} />
				<CompanyTabs symbol={ticker.value} activeTab={tab.key} period={view} />
			</div>
			<section aria-label={tab.label}>
				<Panel
					tab={tab}
					file={file}
					period={view}
					periodSwitch={
						tab.hasPeriodSwitch ? (
							<PeriodSwitch value={period} onChange={changePeriod} />
						) : null
					}
				/>
			</section>
		</div>
	);
}

function MissingCompanyState() {
	return (
		<PageState title="We found no company at this address.">
			Check the ticker in the address, or find the company in the screener.
		</PageState>
	);
}

function MissingTabState({ symbol }: { symbol: string }) {
	return (
		<PageState
			title="The company page has no such tab."
			action={{ to: `/companies/${symbol}`, label: "Open the overview" }}
		>
			The address names a tab that the company page does not have.
		</PageState>
	);
}

const SCREENER_ACTION = { to: "/screener", label: "Open the screener" };

/** A centered message for a state without company data, in the style of the not-found page. */
function PageState({
	title,
	action = SCREENER_ACTION,
	children,
}: {
	title: string;
	action?: { to: string; label: string };
	children: ReactNode;
}) {
	return (
		<div className="flex-1 flex items-center justify-center px-4 py-16">
			<section className="flex flex-col items-center text-center max-w-2xl mx-auto">
				<Heading level={1} variant="hero" className="mb-4">
					{title}
				</Heading>
				<Text font="sans" size="lg" className="mb-8">
					{children}
				</Text>
				<Button
					size="lg"
					variant="outline"
					className="px-8 tracking-wide"
					render={<Link to={action.to} />}
				>
					{action.label}
				</Button>
			</section>
		</div>
	);
}

export default CompanyPage;
