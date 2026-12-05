import { describe, expect, it } from "vitest";

import { type ChartSeriesProps, toDataTable } from "./ChartCard";

const percent = (value: number) => `${value.toFixed(1)}%`;

/** Three fiscal years, given oldest first: FY2024 is missing, FY2025 is derived. */
const DATA: ChartSeriesProps = {
	periods: [
		{ label: "FY2023", end: "2023-09-30" },
		{ label: "FY2024", end: "2024-09-28" },
		{ label: "FY2025", end: "2025-09-27" },
	],
	series: [
		{
			key: "rnd",
			name: "R&D share of revenue",
			points: [{ value: 7.8 }, { value: null }, { value: 8.3, derived: true }],
			format: percent,
		},
	],
};

describe("toDataTable", () => {
	it("should list the periods newest first when the periods come oldest first", () => {
		const expectedResult = ["FY2025", "FY2024", "FY2023"];

		const result = toDataTable(DATA).periods.map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should list the periods newest first when the periods come in no order", () => {
		const shuffled = {
			...DATA,
			periods: [DATA.periods[1], DATA.periods[2], DATA.periods[0]],
		};
		const series = [
			{ ...DATA.series[0], points: [{ value: 2 }, { value: 3 }, { value: 1 }] },
		];

		const expectedResult = ["3.0%", "2.0%", "1.0%"];

		const result = toDataTable({ ...shuffled, series }).rows[0].cells.map(
			(cell) => (cell.kind === "value" ? cell.text : null),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should give a missing cell when the value is null", () => {
		const expectedResult = { kind: "missing" };

		const result = toDataTable(DATA).rows[0].cells[1];

		expect(result).toEqual(expectedResult);
	});

	it("should give a missing cell when the series has no point for the period", () => {
		const series = [{ ...DATA.series[0], points: [{ value: 7.8 }] }];

		const expectedResult = { kind: "missing" };

		const result = toDataTable({ ...DATA, series }).rows[0].cells[0];

		expect(result).toEqual(expectedResult);
	});

	it("should mark the cell as derived when the value is derived", () => {
		const expectedResult = { kind: "value", text: "8.3%", derived: true };

		const result = toDataTable(DATA).rows[0].cells[0];

		expect(result).toEqual(expectedResult);
	});

	it("should not mark the cell as derived when the value is reported", () => {
		const expectedResult = { kind: "value", text: "7.8%", derived: false };

		const result = toDataTable(DATA).rows[0].cells[2];

		expect(result).toEqual(expectedResult);
	});
});
