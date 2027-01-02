import { TriangleAlert } from "lucide-react";
import { type ReactNode, Suspense, useEffect, useState } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router";

import { CompanyMasthead } from "@/components/company/CompanyMasthead";
import { CompanyTabs } from "@/components/company/CompanyTabs";
import { PeriodSwitch } from "@/components/company/PeriodSwitch";
import { BrandLoader } from "@/components/ui/brand-loader";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { cn } from "@/lib/utils";
import { usePageTravel } from "../../contexts/PageTravelContext";
import { useCompanyFile } from "../../hooks/useCompanyFile";
import { annualOnlyNote } from "../../lib/company/annualOnly";
import type { CompanyFile } from "../../lib/company/companyFile";
import { companyRoute } from "../../lib/company/companyRoute";
import { oldFiguresNote } from "../../lib/company/oldFigures";
import {
	type CompanyTab,
	type PeriodView,
	periodQuery,
} from "../../lib/company/tabs";
import type { Ticker } from "../../lib/domain/ticker";
import { tabSegment } from "../../lib/head/pageHead";
import { loadTab, TAB_PANELS } from "./tabs";

/**
 * The company page at `/companies/:symbol`, `/companies/:symbol/:tab`, and
 * `/companies/:symbol/:tab/:part`.
 *
 * `companyRoute` reads the URL. A symbol that is not a valid ticker shows the
 * missing state, the same state as a ticker that `companies.json` does not
 * list. An unknown tab shows the no-such-tab state. A redirect replaces the
 * URL. Otherwise the page loads the company file through `useCompanyFile` and
 * shows the loading, missing, failed or loaded state.
 */
function CompanyPage() {
	const { symbol = "", ...rest } = useParams();
	const [search] = useSearchParams();

	const route = companyRoute(symbol, tabSegment(rest), search);

	switch (route.kind) {
		case "missingCompany":
			return <MissingCompanyState />;
		case "missingTab":
			return <MissingTabState symbol={route.symbol} />;
		case "redirect":
			return <Navigate to={route.to} replace />;
		case "show":
			return (
				<CompanyContent
					ticker={route.ticker}
					tab={route.tab}
					period={route.period}
				/>
			);
	}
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
	// The code of the tab loads next to the company file, not after it.
	useEffect(() => loadTab(tab.key), [tab.key]);

	switch (state.status) {
		case "loading":
			return <LoadingCompanyState />;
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
 * strip, and the panel of the tab. On a tab with the period switch, the
 * switch sits above the cards and stays at the top of the window while the
 * reader scrolls them. A tab without it passes the annual view to its panel.
 * For a company without quarters, a line in place of the switch says why the
 * page is annual only, and `?period=quarterly` has no effect. If the figures of
 * the view are old, a notice above them says so. Filings shows no figures, so it
 * has no notice.
 * The page is at least as tall as the window, so the footer stays below it while
 * a panel, such as Financials, still loads.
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
	const note = tab.hasPeriodSwitch ? annualOnlyNote(file) : null;
	const hasSwitch = tab.hasPeriodSwitch && note === null;
	const view = hasSwitch ? period : "annual";
	const oldNote = tab.key === "filings" ? null : oldFiguresNote(file, view);
	const changePeriod = (next: PeriodView) => setSearch(periodQuery(next));
	return (
		<div className="w-full min-h-svh max-w-6xl mx-auto px-4 py-10 flex flex-col gap-6">
			<div className="flex flex-col">
				<CompanyMasthead company={file.company} />
				<CompanyTabs symbol={ticker.value} activeTab={tab.key} period={view} />
			</div>
			<section aria-label={tab.label} className="flex flex-col gap-4">
				{oldNote !== null && <OldFiguresNotice>{oldNote}</OldFiguresNotice>}
				{note !== null && (
					<Text font="sans" size="sm" className="max-w-none text-left">
						{note}
					</Text>
				)}
				{hasSwitch && (
					<div className="sticky top-0 z-20 -mx-4 bg-background px-4 py-2 print:static">
						<PeriodSwitch value={period} onChange={changePeriod} />
					</div>
				)}
				{/* A focused control of a card scrolls clear of the bar (WCAG 2.4.11, Focus Not Obscured). */}
				<div
					className={cn(
						hasSwitch && "[&_:is(a,button,input,[tabindex])]:scroll-mt-16",
					)}
				>
					{/* The name and the tabs do not wait for the code of the panel. */}
					<Suspense fallback={<LoadingTabState tab={tab} />}>
						<Panel tab={tab} file={file} period={view} />
					</Suspense>
				</div>
			</section>
		</div>
	);
}

/** The mark below the tab strip while the code of `tab` loads. It stands where Financials shows its own. */
function LoadingTabState({ tab }: { tab: CompanyTab }) {
	return (
		<div className="flex justify-center py-16">
			<BrandLoader label={`Loading ${tab.label}`} />
		</div>
	);
}

/** A framed line with a warning sign, above figures that are old. */
function OldFiguresNotice({ children }: { children: string }) {
	return (
		<div className="flex items-start gap-3 rounded-lg border border-border bg-card px-4 py-3">
			<TriangleAlert
				aria-hidden="true"
				className="size-5 shrink-0 text-warning"
			/>
			<Text
				font="sans"
				size="sm"
				tone="foreground"
				className="max-w-none text-left"
			>
				{children}
			</Text>
		</div>
	);
}

/**
 * The mark in the middle of the page while the company file loads.
 *
 * The state is as tall as the window, so the footer starts below it. The company does not push the
 * footer away when it shows. The padding keeps the mark near the middle of the window. On a page that
 * the mark travels to, the state fills only the free space, because the travel measures the footer
 * against it. The state keeps that height after the travel, so the mark stays where it landed.
 */
function LoadingCompanyState() {
	const { isTraveling } = usePageTravel();
	const [cameByTravel] = useState(isTraveling);
	return (
		<div
			className={cn(
				"flex-1 flex items-center justify-center px-4",
				!cameByTravel && "min-h-svh pb-48",
			)}
		>
			<BrandLoader label="Loading company" />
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
				<Heading level={1} variant="hero" className="mb-4 leading-tight">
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
