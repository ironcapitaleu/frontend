import { describe, expect, it } from "vitest";

import { goldStatementLayouts } from "../../test/fixtures/company/gold-statement-layouts";
import { InvalidStatementLayouts } from "./errors";
import { parseStatementLayouts } from "./parseStatementLayouts";

/** A concept row of the file, with `change` on top. */
function rowWith(change: object = {}): object {
	return {
		kind: "concept",
		concept: "Revenue",
		label: "Total revenue",
		depth: 0,
		weight: 1,
		...change,
	};
}

/** An other row of the file whose one term has `change` on top. */
function otherRowWith(change: object): object {
	const term = { concept: "Goodwill", weight: 1, start: false, children: [] };
	return rowWith({ kind: "other", terms: [{ ...term, ...change }] });
}

/** A file of version 1 whose industrial income statement holds `rows`. */
function fileWith(rows: unknown): unknown {
	const layout = {
		income_statement: [rowWith()],
		balance_sheet: [rowWith()],
		cash_flow: [rowWith()],
	};
	return {
		schema_version: 1,
		layouts: {
			industrial: { ...layout, income_statement: rows },
			bank: layout,
			insurer: layout,
			broker_dealer: layout,
			real_estate: layout,
		},
	};
}

describe("parseStatementLayouts", () => {
	it("should give the rows of a bank in order when the statement is the income statement", () => {
		const expectedResult = [
			"Interest income",
			"Interest expense",
			"Net interest income",
			"Noninterest income",
			"Net revenue",
			"Provision for credit losses",
			"Noninterest expense",
			"Salaries and benefits",
			"Occupancy",
			"Other noninterest expense",
			"Income before tax",
			"Income tax",
			"Other items after tax",
			"Net income",
			"Attributable to the parent",
			"Attributable to noncontrolling interests",
			"Other comprehensive income",
			"Comprehensive income",
		];

		const result = parseStatementLayouts(goldStatementLayouts).bank.income.map(
			({ label }) => label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should keep every field when the row is an other row", () => {
		const row = {
			kind: "other",
			concept: "NetIncome",
			label: "Other items after tax",
			depth: 1,
			weight: 1,
			terms: [
				{ concept: "PretaxIncome", weight: 1, start: true, children: [] },
				{
					concept: "IncomeTaxExpense",
					weight: -1,
					start: false,
					children: [
						{ concept: "CurrentTax", weight: 1, start: false, children: [] },
					],
				},
			],
		};

		const expectedResult = [row];

		const result = parseStatementLayouts(fileWith([row])).industrial.income;

		expect(result).toEqual(expectedResult);
	});

	it("should keep each statement of each template in its own place when the file holds all of them", () => {
		const rowsNamed = (template: string) => ({
			income_statement: [rowWith({ label: `${template} income` })],
			balance_sheet: [rowWith({ label: `${template} balance` })],
			cash_flow: [rowWith({ label: `${template} cash flow` })],
		});
		const file = {
			schema_version: 1,
			layouts: {
				industrial: rowsNamed("industrial"),
				bank: rowsNamed("bank"),
				insurer: rowsNamed("insurer"),
				broker_dealer: rowsNamed("broker_dealer"),
				real_estate: rowsNamed("real_estate"),
			},
		};

		const expectedResult = {
			industrial: [
				"industrial income",
				"industrial balance",
				"industrial cash flow",
			],
			bank: ["bank income", "bank balance", "bank cash flow"],
			insurer: ["insurer income", "insurer balance", "insurer cash flow"],
			broker_dealer: [
				"broker_dealer income",
				"broker_dealer balance",
				"broker_dealer cash flow",
			],
			real_estate: [
				"real_estate income",
				"real_estate balance",
				"real_estate cash flow",
			],
		};

		const result = Object.fromEntries(
			Object.entries(parseStatementLayouts(file)).map(([template, layout]) => [
				template,
				[
					layout.income[0].label,
					layout.balance[0].label,
					layout.cashFlow[0].label,
				],
			]),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out a template when the app does not know it", () => {
		const file = fileWith([rowWith()]) as { layouts: object };
		const withUtility = {
			...file,
			layouts: { ...file.layouts, utility: "any value" },
		};

		const expectedResult = [
			"industrial",
			"bank",
			"insurer",
			"broker_dealer",
			"real_estate",
		];

		const result = Object.keys(parseStatementLayouts(withUtility));

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["the file is no object", [], "the file is not an object"],
		["the version is 2", { schema_version: 2 }, "schema_version is not 1"],
		[
			"a template is missing",
			{ schema_version: 1, layouts: {} },
			"layouts.industrial is not an object",
		],
	])(
		"should throw InvalidStatementLayouts when %s",
		(_condition, file, reason) => {
			const expectedResult = new InvalidStatementLayouts(reason);

			const result = () => parseStatementLayouts(file);

			expect(result).toThrow(expectedResult);
		},
	);

	it.each([
		["the rows are no array", {}, " is not an array"],
		["the statement has no row", [], " is empty"],
		[
			"the kind is unknown",
			[rowWith({ kind: "sum" })],
			"[0].kind is not concept or other",
		],
		[
			"the concept is a number",
			[rowWith({ concept: 1 })],
			"[0].concept is not a text with at least one character",
		],
		[
			"the label is empty",
			[rowWith({ label: "" })],
			"[0].label is not a text with at least one character",
		],
		[
			"the depth is negative",
			[rowWith({ depth: -1 })],
			"[0].depth is not a whole number of 0 or more",
		],
		[
			"the depth is a fraction",
			[rowWith({ depth: 0.5 })],
			"[0].depth is not a whole number of 0 or more",
		],
		[
			"the weight is zero",
			[rowWith({ weight: 0 })],
			"[0].weight is not 1 or -1",
		],
		[
			"an other row has no term",
			[rowWith({ kind: "other", terms: [] })],
			"[0].terms is empty",
		],
		[
			"a term has no start",
			[otherRowWith({ start: undefined })],
			"[0].terms[0].start is not true or false",
		],
		[
			"a term has no children",
			[otherRowWith({ children: undefined })],
			"[0].terms[0].children is not an array",
		],
		[
			"the weight of a term is zero",
			[otherRowWith({ weight: 0 })],
			"[0].terms[0].weight is not 1 or -1",
		],
		[
			"a child of a term has no concept",
			[otherRowWith({ children: [{ weight: 1, start: false, children: [] }] })],
			"[0].terms[0].children[0].concept is not a text with at least one character",
		],
	])(
		"should throw InvalidStatementLayouts when %s",
		(_condition, rows, detail) => {
			const expectedResult = new InvalidStatementLayouts(
				`layouts.industrial.income_statement${detail}`,
			);

			const result = () => parseStatementLayouts(fileWith(rows));

			expect(result).toThrow(expectedResult);
		},
	);
});
