import type { ComponentType, ReactNode } from "react";

import type { CompanyFile } from "../../../lib/company/companyFile";
import type { CompanyTab, PeriodView } from "../../../lib/company/tabs";
import type { TabKey } from "../../../lib/company/types";
import { CapitalStructurePanel } from "./CapitalStructurePanel";
import { EmptyPanel } from "./EmptyPanel";
import { FilingsPanel } from "./FilingsPanel";
import { FinancialsPanel } from "./FinancialsPanel";
import { OverviewPanel } from "./OverviewPanel";
import { SegmentsPanel } from "./SegmentsPanel";
import { ShareholderReturnsPanel } from "./ShareholderReturnsPanel";

/** What `CompanyPage` passes to the panel of the active tab. */
export interface TabPanelProps {
	readonly tab: CompanyTab;
	/** The company file of the page, which the panel draws its cards from. */
	readonly file: CompanyFile;
	/** The view of the Annual / Quarterly switch. A tab without the switch is annual. */
	readonly period: PeriodView;
	/**
	 * The Annual / Quarterly switch, or `null` for a tab without it. The panel
	 * places it above its cards.
	 */
	readonly periodSwitch: ReactNode;
}

/**
 * The panel of each tab of the company page. `CompanyPage` renders the panel
 * of the active tab below the tab strip. A tab whose cards are not built
 * shows {@link EmptyPanel}.
 */
export const TAB_PANELS: Record<TabKey, ComponentType<TabPanelProps>> = {
	overview: OverviewPanel,
	financials: FinancialsPanel,
	segments: SegmentsPanel,
	shareholderReturns: ShareholderReturnsPanel,
	capitalStructure: CapitalStructurePanel,
	filings: FilingsPanel,
};
