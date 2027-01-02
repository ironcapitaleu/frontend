import type { ComponentType } from "react";

import type { CompanyFile } from "../../../lib/company/companyFile";
import type { CompanyTab, PeriodView } from "../../../lib/company/tabs";
import type { TabKey } from "../../../lib/company/types";
import {
	type PageOnDemand,
	pageOnDemand,
} from "../../../lib/pages/pageOnDemand";
import { OverviewPanel } from "./OverviewPanel";

/** What `CompanyPage` passes to the panel of the active tab. */
export interface TabPanelProps {
	readonly tab: CompanyTab;
	/** The company file of the page, which the panel draws its cards from. */
	readonly file: CompanyFile;
	/** The view of the Annual / Quarterly switch. A tab without the switch is annual. */
	readonly period: PeriodView;
}

/**
 * The panel of each tab of the company page. `CompanyPage` renders the panel
 * of the active tab below the tab strip. A tab whose cards are not built
 * shows `EmptyPanel`.
 *
 * Overview is part of the code of the page, because most visitors open it first. Every other tab
 * loads its own code.
 */
export const TAB_PANELS: Record<
	TabKey,
	ComponentType<TabPanelProps> | PageOnDemand<TabPanelProps>
> = {
	overview: OverviewPanel,
	financials: pageOnDemand(async () => ({
		default: (await import("./FinancialsPanel")).FinancialsPanel,
	})),
	segments: pageOnDemand(async () => ({
		default: (await import("./SegmentsPanel")).SegmentsPanel,
	})),
	shareholderReturns: pageOnDemand(async () => ({
		default: (await import("./ShareholderReturnsPanel"))
			.ShareholderReturnsPanel,
	})),
	capitalStructure: pageOnDemand(async () => ({
		default: (await import("./CapitalStructurePanel")).CapitalStructurePanel,
	})),
	filings: pageOnDemand(async () => ({
		default: (await import("./FilingsPanel")).FilingsPanel,
	})),
};

/** Loads the code of a tab ahead. A failure is silent here, because the render of the tab reports it. */
export function loadTab(key: TabKey): void {
	const panel = TAB_PANELS[key];
	if ("load" in panel) panel.load().catch(() => {});
}
