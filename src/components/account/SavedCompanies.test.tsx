import userEvent from "@testing-library/user-event";
import { afterAll, describe, expect, it } from "vitest";

import { useScreenerSnapshot } from "../../hooks/useScreenerSnapshot";
import { Toaster } from "../ui/sonner";
import type { SavedItemsGateway } from "../../lib/savedItems/gateway";
import type { ScreenerRow, ScreenerSource } from "../../lib/screener/source";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { makeScreenerRow } from "../../test/fixtures/screener/screener-rows";
import { render, screen, waitFor, within } from "../../test/render";
import { SavedCompanies } from "./SavedCompanies";

const acme = makeScreenerRow({ cik: "0000000001", name: "ACME CORP" });
const zeta = makeScreenerRow({ cik: "0000000002", name: "ZETA CORP" });

const holding = (...rows: ScreenerRow[]) =>
	inMemorySavedItems(
		rows.map(({ cik }) => ({ cik, savedAt: new Date("2026-12-01") })),
	);

const withRows = (...rows: ScreenerRow[]): ScreenerSource => ({
	load: async () => ({ asOf: "2026-10-30", rows }),
});

/** The section with a load of its own. */
function Section({ gateway }: { gateway: SavedItemsGateway }) {
	return <SavedCompanies gateway={gateway} figures={useScreenerSnapshot()} />;
}

/** Counts the runs of `call`. The first `failures` runs fail. */
function counted<T>(call: () => Promise<T>, failures: number) {
	const counter = {
		runs: 0,
		call: async () => {
			counter.runs += 1;
			if (counter.runs <= failures) throw new Error("offline");
			return call();
		},
	};
	return counter;
}

describe("SavedCompanies", () => {
	it.each([
		["companies", { companies: 1, figures: 0 }],
		["figures", { companies: 0, figures: 1 }],
	])(
		"should load only the %s again when only they failed",
		async (_, failures) => {
			const saved = holding(acme);
			const companies = counted(saved.listCompanies, failures.companies);
			const figures = counted(withRows(acme).load, failures.figures);
			const gateway = { ...saved, listCompanies: companies.call };
			render(<Section gateway={gateway} />, {
				screenerSource: { load: figures.call },
			});

			const expectedResult = {
				companies: 1 + failures.companies,
				figures: 1 + failures.figures,
			};

			await userEvent.click(
				await screen.findByRole("button", { name: "Try again" }),
			);
			await screen.findByRole("link", { name: /ACME CORP/ });
			const result = { companies: companies.runs, figures: figures.runs };

			expect(result).toEqual(expectedResult);
		},
	);

	it("should move the focus to the list when the user presses Try again", async () => {
		const figures = counted(withRows(acme).load, 1);
		render(<Section gateway={holding(acme)} />, {
			screenerSource: { load: figures.call },
		});

		const expectedResult = screen.getByRole("region", {
			name: "Saved companies",
		});

		await userEvent.click(
			await screen.findByRole("button", { name: "Try again" }),
		);
		await screen.findByRole("link", { name: /ACME CORP/ });
		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});

	it("should leave the focus where it is when the user moved on during the removal", async () => {
		let answer = () => {};
		const gateway: SavedItemsGateway = {
			...holding(acme, zeta),
			removeCompany: () =>
				new Promise((resolve) => {
					answer = resolve;
				}),
		};
		render(<Section gateway={gateway} />, {
			screenerSource: withRows(acme, zeta),
		});
		await userEvent.click(
			await screen.findByRole("button", { name: "Remove ACME CORP" }),
		);
		const next = screen.getByRole("button", { name: "Remove ZETA CORP" });
		next.focus();

		const expectedResult = next;

		answer();
		await waitFor(() => {
			if (screen.queryByRole("button", { name: "Remove ACME CORP" })) {
				throw new Error("still in the list");
			}
		});
		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});

	describe("toasts", () => {
		// A pressed toast changes the page once more after 200 ms. If the file ends
		// before that, the page is gone, and the run fails.
		afterAll(() => new Promise((resolve) => setTimeout(resolve, 250)));

		/** Shows one saved company. The first `failures` calls of each change fail. */
		const renderWithToasts = (
			name: string,
			failures: { remove?: number; save?: number } = {},
		) => {
			const row = { ...acme, name };
			const saved = holding(row);
			const remove = counted(
				() => saved.removeCompany(row.cik),
				failures.remove ?? 0,
			);
			const save = counted(
				() => saved.saveCompany(row.cik),
				failures.save ?? 0,
			);
			const gateway = {
				...saved,
				removeCompany: remove.call,
				saveCompany: save.call,
			};
			const list = (shown: boolean) => (
				<>
					{shown && <Section gateway={gateway} />}
					<Toaster />
				</>
			);
			const { rerender } = render(list(true), {
				screenerSource: withRows(row),
			});
			return { remove, save, leave: () => rerender(list(false)) };
		};

		const press = async (name: string) =>
			userEvent.click(await screen.findByRole("button", { name }));

		it("should remove the company when the user presses Try again", async () => {
			renderWithToasts("RETRY CORP", { remove: 1 });

			const expectedResult = "RETRY CORP is removed.";

			await press("Remove RETRY CORP");
			await press("Try again");
			const result = await screen.findByText(/^RETRY CORP is/);

			expect(result).toHaveTextContent(expectedResult);
		});

		it("should restore the company when the user presses Try again after a failed Undo", async () => {
			renderWithToasts("RESTORE CORP", { save: 1 });

			const expectedResult = "Remove RESTORE CORP";

			await press("Remove RESTORE CORP");
			await press("Undo");
			await press("Try again");
			const result = await screen.findByRole("button", { name: /^Remove/ });

			expect(result).toHaveAccessibleName(expectedResult);
		});

		it.each([
			["Try again", "TWICE CORP", { remove: 1 }, { removals: 2, saves: 0 }],
			["Undo", "UNDO CORP", {}, { removals: 1, saves: 1 }],
		])(
			"should send one request when the user double-clicks %s",
			async (label, name, failures, requests) => {
				const { remove, save } = renderWithToasts(name, failures);

				const expectedResult = requests;

				await press(`Remove ${name}`);
				await userEvent.dblClick(
					await screen.findByRole("button", { name: label }),
				);
				await screen.findByText(new RegExp(`^${name} is`));
				const result = { removals: remove.runs, saves: save.runs };

				expect(result).toEqual(expectedResult);
			},
		);

		it.each([
			[
				"the user removes the company again",
				"AGAIN CORP",
				() => press("Remove AGAIN CORP"),
			],
			["the section goes away", "AWAY CORP", null],
		])("should close the toast when %s", async (_, name, change) => {
			const { leave } = renderWithToasts(name, { remove: 1 });
			await press(`Remove ${name}`);
			await screen.findByText(`${name} was not removed.`);

			const expectedResult = null;

			await (change ?? leave)();
			await waitFor(() => {
				if (screen.queryByText(`${name} was not removed.`)) {
					throw new Error("still open");
				}
			});
			const result = screen.queryByText(`${name} was not removed.`);

			expect(result).toBe(expectedResult);
		});

		it("should move the focus to the list when the removal starts from a toast", async () => {
			renderWithToasts("FOCUS CORP", { remove: 1 });

			const expectedResult = screen.getByRole("region", {
				name: "Saved companies",
			});

			await press("Remove FOCUS CORP");
			await press("Try again");
			await screen.findByText("FOCUS CORP is removed.");
			const result = document.activeElement;

			expect(result).toBe(expectedResult);
		});

		it("should restore the first company when the user presses its Undo after a second removal", async () => {
			const first = { ...acme, name: "FIRST CORP" };
			const second = { ...zeta, name: "SECOND CORP" };
			render(
				<>
					<Section gateway={holding(first, second)} />
					<Toaster />
				</>,
				{ screenerSource: withRows(first, second) },
			);
			await press("Remove FIRST CORP");
			const text = await screen.findByText("FIRST CORP is removed.");
			await press("Remove SECOND CORP");
			await screen.findByText("SECOND CORP is removed.");
			const toast = text.closest<HTMLElement>("[data-sonner-toast]");
			if (toast === null) throw new Error("no toast");

			const expectedResult = "Remove FIRST CORP";

			await userEvent.click(
				within(toast).getByRole("button", { name: "Undo" }),
			);
			const result = await screen.findByRole("button", { name: /^Remove/ });

			expect(result).toHaveAccessibleName(expectedResult);
		});

		it("should offer no Undo when the section went away during the removal", async () => {
			let answer = () => {};
			const gateway: SavedItemsGateway = {
				...holding(acme),
				removeCompany: () =>
					new Promise((resolve) => {
						answer = resolve;
					}),
			};
			const { rerender } = render(
				<>
					<Section gateway={gateway} />
					<Toaster />
				</>,
				{ screenerSource: withRows(acme) },
			);
			await press("Remove ACME CORP");

			const expectedResult = null;

			rerender(<Toaster />);
			answer();
			await screen.findByText("ACME CORP is removed.");
			const result = screen.queryByRole("button", { name: "Undo" });

			expect(result).toBe(expectedResult);
		});
	});
});
