import type { CompanyFile, Segment } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "./gold-company-files";

/** One billion, the unit of the made-up revenues below. */
const BILLION = 1_000_000_000;

/** The member of the business segment that holds the parts. */
export const GOOGLE_SERVICES = "GoogleServices";

/**
 * The made-up revenue of each part of Google Services, in billions, one value
 * per fiscal year of the Alphabet fixture, FY2015 to FY2025. The values are
 * close to the filed ones from FY2017 on, and invented before.
 */
const PART_REVENUE: readonly (readonly [string, string, number[]])[] = [
	[
		"goog:GoogleSearchOtherMember",
		"Google Search & other",
		[52, 63, 70, 85, 98, 104, 149, 163, 175, 198, 220],
	],
	[
		"goog:YouTubeAdvertisingRevenueMember",
		"YouTube ads",
		[5, 7, 8, 11, 15, 20, 29, 29, 32, 36, 40],
	],
	[
		"goog:GoogleNetworkMember",
		"Google Network",
		[15, 16, 18, 20, 22, 23, 32, 33, 31, 30, 30],
	],
	[
		"goog:SubscriptionsPlatformsAndDevicesMember",
		"Subscriptions, platforms, and devices",
		[4, 6, 11, 14, 17, 22, 28, 29, 35, 40, 48],
	],
];

/**
 * The Alphabet company file of the gold fixtures plus four made-up entries on
 * the `subsegment` axis of schema version 3, each a part of Google Services.
 * Use it to arrange the parts of Segments until the gold fixtures hold parts.
 *
 * @throws Error when a part holds another count of fiscal years than the
 * Alphabet fixture, so a refresh of the gold fixtures fails here.
 */
export function alphabetWithParts(): CompanyFile {
	const alphabet = parseCompanyFile(goldCompanyFiles.GOOGL);
	const years = alphabet.segments.fiscalYears.length;
	for (const [, name, revenue] of PART_REVENUE) {
		if (revenue.length !== years) {
			throw new Error(
				`[InvalidFixture] A part does not span the fiscal years of Alphabet, Reason: '${name} holds ${revenue.length}, Alphabet holds ${years}'`,
			);
		}
	}
	const parts: Segment[] = PART_REVENUE.map(([member, name, revenue]) => ({
		axis: "subsegment",
		member,
		name,
		parentMember: GOOGLE_SERVICES,
		revenue: revenue.map((value) => value * BILLION),
		operatingIncome: revenue.map(() => null),
	}));
	return {
		...alphabet,
		segments: {
			...alphabet.segments,
			segments: [...alphabet.segments.segments, ...parts],
		},
	};
}
