import type { CompanyFile, Segment } from "../../../lib/company/companyFile";
import { parseCompanyFile } from "../../../lib/company/parseCompanyFile";
import { goldCompanyFiles } from "./gold-company-files";

/** One billion, the unit of the made-up revenues below. */
const BILLION = 1_000_000_000;

/**
 * The made-up revenue of each product of Apple, in billions, one value per
 * fiscal year of the Apple fixture, FY2015 to FY2026. The values are close to
 * the filed ones up to FY2025, and FY2026 is invented.
 */
const PRODUCT_REVENUE: readonly (readonly [string, string, number[]])[] = [
	[
		"aapl:IPhoneMember",
		"iPhone",
		[155, 137, 141, 165, 142, 138, 192, 205, 201, 201, 210, 220],
	],
	[
		"us-gaap:ServiceMember",
		"Services",
		[20, 24, 30, 37, 46, 54, 68, 78, 85, 96, 109, 120],
	],
	[
		"aapl:WearablesHomeandAccessoriesMember",
		"Wearables, Home and Accessories",
		[10, 11, 13, 17, 25, 31, 38, 41, 40, 37, 36, 36],
	],
	["aapl:MacMember", "Mac", [25, 23, 26, 25, 26, 29, 35, 40, 29, 30, 34, 36]],
	["aapl:IPadMember", "iPad", [23, 21, 19, 19, 21, 24, 32, 29, 28, 27, 28, 29]],
];

/**
 * The Apple company file of the gold fixtures plus five made-up entries on
 * the `product` axis of schema version 3. No product names a parent member.
 * Use it to arrange the products of Segments until the gold fixtures hold
 * products.
 *
 * @throws Error when a product holds another count of fiscal years than the
 * Apple fixture, so a refresh of the gold fixtures fails here.
 */
export function appleWithProducts(): CompanyFile {
	const apple = parseCompanyFile(goldCompanyFiles.AAPL);
	const years = apple.segments.fiscalYears.length;
	for (const [, name, revenue] of PRODUCT_REVENUE) {
		if (revenue.length !== years) {
			throw new Error(
				`[InvalidFixture] A product holds another count of fiscal years than Apple, Reason: '${name} holds ${revenue.length}, Apple holds ${years}'`,
			);
		}
	}
	const products: Segment[] = PRODUCT_REVENUE.map(
		([member, name, revenue]) => ({
			axis: "product",
			member,
			name,
			parentMember: null,
			revenue: revenue.map((value) => value * BILLION),
			operatingIncome: revenue.map(() => null),
		}),
	);
	return {
		...apple,
		segments: {
			...apple.segments,
			segments: [...apple.segments.segments, ...products],
		},
	};
}
