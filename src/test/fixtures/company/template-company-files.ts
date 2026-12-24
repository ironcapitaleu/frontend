/**
 * # Company files of a bank and an insurer
 *
 * The company file of JPMorgan Chase and of Travelers, cut to the lines that
 * their statement layout holds, over three fiscal years and four quarters.
 *
 * - Source: the gold release of development,
 *   `releases/2026-12-24-fae0a591-f0b3-4d85-8fa7-b4df648f5a07/gold.tar.gz`.
 * - Read on 2026-12-24. The values are the same as in the release.
 * - The shares and filings are the made-up ones of `minimal-company-file.ts`,
 *   and there are no segments, since no test of a statement reads them.
 *   {@link jpmorganWithSegments} adds the three business segments of the same
 *   release.
 */
import jpmorgan from "./0000019617.json?raw";
import travelers from "./0000086312.json?raw";
import { minimalCompanyFile } from "./minimal-company-file";

/** The parsed company file of JPMorgan Chase, which has the template `bank`. */
export const jpmorganCompanyFile: unknown = {
	...minimalCompanyFile(),
	segments: { fiscal_year_ends: [], segments: [] },
	...JSON.parse(jpmorgan),
};

/** The parsed company file of Travelers, which has the template `insurer`. */
export const travelersCompanyFile: unknown = {
	...minimalCompanyFile(),
	segments: { fiscal_year_ends: [], segments: [] },
	...JSON.parse(travelers),
};

/** The company file of JPMorgan Chase with the revenue of its three business segments. */
export const jpmorganWithSegments: unknown = {
	...minimalCompanyFile(),
	...JSON.parse(jpmorgan),
	segments: {
		fiscal_year_ends: ["2023-12-31", "2024-12-31", "2025-12-31"],
		segments: [
			segment(
				"AssetandWealthManagementSegment",
				"Asset & Wealth Management",
				[19827000000, 21578000000, 24073000000],
			),
			segment(
				"CommercialAndInvestmentBank",
				"Commercial & Investment Bank",
				[64353000000, 70114000000, 78454000000],
			),
			segment(
				"ConsumerCommunityBanking",
				"Consumer & Community Banking",
				[70148000000, 71507000000, 76029000000],
			),
		],
	},
};

/** Returns a business segment with a revenue for each fiscal year and no operating income. */
function segment(member: string, name: string, revenue: readonly number[]) {
	return {
		axis: "business",
		member,
		name,
		parent_member: null,
		template: null,
		revenue,
		operating_income: revenue.map(() => null),
	};
}
