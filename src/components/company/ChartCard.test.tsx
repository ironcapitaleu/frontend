import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";

import { SeriesFocusProvider, useSeriesFocus } from "@/components/ui/chart";
import { ChartCard, type ChartSeriesProps, toDataTable } from "./ChartCard";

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

/** Previews "gross" in the focus of the page, as a hover on a chip does. */
function PreviewGross() {
	const { setPreview } = useSeriesFocus([]);
	return (
		<button type="button" onClick={() => setPreview("gross")}>
			Preview
		</button>
	);
}

describe("toDataTable", () => {
	it("should list the periods newest first when the periods come oldest first", () => {
		const expectedResult = ["FY2025", "FY2024", "FY2023"];

		const result = toDataTable(DATA).periods.map(({ label }) => label);

		expect(result).toEqual(expectedResult);
	});

	it("should list the periods oldest first when the table order is oldest first", () => {
		const shuffled = {
			...DATA,
			periods: [DATA.periods[2], DATA.periods[0], DATA.periods[1]],
		};

		const expectedResult = ["FY2023", "FY2024", "FY2025"];

		const result = toDataTable(shuffled, "oldestFirst").periods.map(
			({ label }) => label,
		);

		expect(result).toEqual(expectedResult);
	});

	it("should order the cells with their periods when the periods come in no order", () => {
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

describe("ChartCard", () => {
	function renderCard(
		props: Partial<Omit<ComponentProps<typeof ChartCard>, "data" | "table">>,
	) {
		render(
			<ChartCard
				number="1.7"
				title="Research and Development"
				caption="FY2023 to FY2025 · Percent of revenue"
				chart={<div>Plot</div>}
				data={DATA}
				{...props}
			/>,
		);
	}

	it("should show the table when the page sets showsTable", () => {
		renderCard({ showsTable: true });

		const expectedResult = "R&D share of revenue";

		const result = within(screen.getByRole("table")).getByRole(
			"rowheader",
		).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should report the new choice when the reader presses the button", async () => {
		const onShowsTableChange = vi.fn();
		renderCard({ showsTable: false, onShowsTableChange });

		const expectedResult = [[true]];

		await userEvent.click(screen.getByRole("button", { name: "Data" }));
		const result = onShowsTableChange.mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the chart when the page holds the choice and does not change it", async () => {
		renderCard({ showsTable: false, onShowsTableChange: () => {} });

		const expectedResult = true;

		await userEvent.click(screen.getByRole("button", { name: "Data" }));
		const result = screen.queryByText("Plot") !== null;

		expect(result).toBe(expectedResult);
	});

	it("should put the actions after the button when actions are given", () => {
		renderCard({ actions: <button type="button">Sources</button> });

		const expectedResult = ["Data", "Sources"];

		const result = screen
			.getAllByRole("button")
			.map((button) => button.textContent);

		expect(result).toEqual(expectedResult);
	});

	/** Two margins with values and one without, in the order of the chart. */
	const MARGINS: ChartSeriesProps = {
		periods: DATA.periods.slice(0, 1),
		series: [
			{
				key: "gross",
				name: "Gross",
				points: [{ value: null }],
				format: percent,
			},
			{
				key: "operating",
				name: "Operating",
				points: [{ value: 20 }],
				format: percent,
			},
			{ key: "net", name: "Net", points: [{ value: 10 }], format: percent },
		],
	};

	/** Renders the "Data" table of `MARGINS` with a focus, and returns the names of its faded rows. */
	function fadedRows(focus: string[]): (string | null)[] {
		render(
			<ChartCard
				title="Margins"
				caption="FY2023"
				chart={<div>Plot</div>}
				data={MARGINS}
				showsTable
				focus={focus}
			/>,
		);
		return screen
			.getAllByRole("rowheader")
			.filter((header) => header.closest("[data-faded]") !== null)
			.map((header) => header.textContent);
	}

	it("should fade the row of a series with no value when a focus holds", () => {
		const focus = ["net"];

		const expectedResult = ["Gross", "Operating"];

		const result = fadedRows(focus);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the row of a series with no value when the focus of the page names it", () => {
		const focus = ["gross"];
		render(
			<SeriesFocusProvider keys={["gross", "operating", "net"]} focus={focus}>
				<ChartCard
					title="Margins"
					caption="FY2023"
					chart={<div>Plot</div>}
					data={MARGINS}
					showsTable
				/>
			</SeriesFocusProvider>,
		);

		const expectedResult = ["Operating", "Net"];

		const result = screen
			.getAllByRole("rowheader")
			.filter((header) => header.closest("[data-faded]") !== null)
			.map((header) => header.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the row of a series with no value when the page previews it", async () => {
		const focus = ["net"];
		render(
			<SeriesFocusProvider keys={["gross", "operating", "net"]} focus={focus}>
				<PreviewGross />
				<ChartCard
					title="Margins"
					caption="FY2023"
					chart={<div>Plot</div>}
					data={MARGINS}
					showsTable
				/>
			</SeriesFocusProvider>,
		);

		const expectedResult = ["Operating"];

		await userEvent.click(screen.getByRole("button", { name: "Preview" }));
		const result = screen
			.getAllByRole("rowheader")
			.filter((header) => header.closest("[data-faded]") !== null)
			.map((header) => header.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should fade no row when the focus names every drawn series", () => {
		const focus = ["operating", "net"];

		const expectedResult: string[] = [];

		const result = fadedRows(focus);

		expect(result).toEqual(expectedResult);
	});
});
