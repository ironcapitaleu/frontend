import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Toaster } from "../../../components/ui/sonner";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { act, fireEvent, render, screen } from "../../../test/render";

const CHOICES = [{ key: "revenue", label: "Revenue" }];

type UseFactsSheet = typeof import("./useFactsSheet").useFactsSheet;

function Page({ useSheet }: { useSheet: UseFactsSheet }) {
	const { show, sheet } = useSheet({
		file: {} as CompanyFile,
		factsOf: () => null,
		figures: CHOICES,
		names: CHOICES,
		periods: CHOICES,
	});
	return (
		<>
			<button type="button" onClick={() => show("revenue", "revenue")}>
				$391 billion
			</button>
			{sheet}
		</>
	);
}

const View = () => <p>Filed facts</p>;

/** Renders a page with one figure, whose view of the facts loads through `load`. */
async function renderPage(load: () => Promise<object>) {
	vi.resetModules();
	vi.doMock("../../../components/company/ValueFactsSheet", load);
	const { useFactsSheet } = await import("./useFactsSheet");
	render(
		<>
			<Page useSheet={useFactsSheet} />
			<Toaster />
		</>,
	);
}

const figure = () => screen.queryByRole("button", { name: "$391 billion" });

describe("useFactsSheet", () => {
	beforeEach(() => {
		vi.doMock("../../../hooks/useValueOrigins", () => ({
			useValueOrigins: () => ({ state: { status: "loading" }, retry: vi.fn() }),
		}));
	});

	afterEach(() => {
		vi.doUnmock("../../../components/company/ValueFactsSheet");
		vi.doUnmock("../../../hooks/useValueOrigins");
	});

	it("should keep the page when the code of the view does not load", async () => {
		await renderPage(() => Promise.reject(new Error("404")));

		const expectedResult = true;

		await act(async () => void fireEvent.click(figure() as HTMLElement));
		await screen.findByText("This part of the page did not load.");
		const result = figure() !== null;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["waits", () => {}, 1],
		["presses something else", () => fireEvent.pointerDown(document.body), 0],
	])(
		"should open the view only for a reader who stays when the reader %s before its code is there",
		async (_, move, count) => {
			let arrive = () => {};
			const code = new Promise<object>((resolve) => {
				arrive = () => resolve({ ValueFactsSheet: View });
			});
			await renderPage(() => code);

			const expectedResult = count;

			fireEvent.click(figure() as HTMLElement);
			move();
			await act(async () => arrive());
			await act(() => vi.dynamicImportSettled());
			const result = screen.queryAllByText("Filed facts").length;

			expect(result).toBe(expectedResult);
		},
	);
});
