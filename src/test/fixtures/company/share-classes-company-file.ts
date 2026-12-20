import { minimalCompanyFile } from "./minimal-company-file";

/** One entry of `shares.classes` of a company file. */
export interface ShareClassEntry {
	member: string;
	name: string;
	shares_outstanding: (number | null)[];
}

/**
 * Three made-up classes over the six dates of
 * {@link shareClassesCompanyFile}. No class has a count on the first date,
 * and Class B has none on the fifth.
 */
export function exampleShareClasses(): ShareClassEntry[] {
	return [
		{
			member: "CommonClassA",
			name: "Class A",
			shares_outstanding: [null, 600, 605, 610, 615, 620],
		},
		{
			member: "CommonClassB",
			name: "Class B",
			shares_outstanding: [null, 300, 298, 296, null, 290],
		},
		{
			member: "CommonClassC",
			name: "Common Class C",
			shares_outstanding: [null, 100, 100, 101, 102, 103],
		},
	];
}

/**
 * Six made-up classes over the six dates of {@link shareClassesCompanyFile},
 * so card 5.6 folds Class E and Class F into "Other classes". Class F has no
 * count on the fifth date.
 */
export function sixShareClasses(): ShareClassEntry[] {
	const counts = (base: number) => [
		null,
		base,
		base,
		base + 1,
		base + 1,
		base + 2,
	];
	return [
		{
			member: "CommonClassA",
			name: "Class A",
			shares_outstanding: counts(400),
		},
		{
			member: "CommonClassB",
			name: "Class B",
			shares_outstanding: counts(250),
		},
		{
			member: "CommonClassC",
			name: "Class C",
			shares_outstanding: counts(150),
		},
		{
			member: "CommonClassD",
			name: "Class D",
			shares_outstanding: counts(100),
		},
		{ member: "CommonClassE", name: "Class E", shares_outstanding: counts(60) },
		{
			member: "CommonClassF",
			name: "Class F",
			shares_outstanding: [null, 40, 40, 41, null, 42],
		},
	];
}

/**
 * The made-up company file of `minimalCompanyFile` with six quarter ends in
 * `shares`, the last on its latest fiscal year end, and `classes` in
 * `shares.classes`. A test or a story arranges the classes of a company with
 * it until the gold fixtures hold classes.
 */
export function shareClassesCompanyFile(
	classes: ShareClassEntry[] = exampleShareClasses(),
) {
	return {
		...minimalCompanyFile(),
		shares: {
			period_ends: [
				"2024-10-27",
				"2025-01-26",
				"2025-04-27",
				"2025-07-27",
				"2025-10-26",
				"2026-01-25",
			],
			shares_outstanding: [990, 1000, 1003, 1007, 1012, 1013],
			split_factor: [1, 1, 1, 1, 1, 1],
			classes,
		},
	};
}
