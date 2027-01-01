import userEvent from "@testing-library/user-event";
import {
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	vi,
} from "vitest";

import App from "../App";
import { loadEveryPage } from "../lib/pages/pageOnDemand";
import { render, screen, waitFor, within } from "../test/render";

// The app loads the code of a page when it opens. The tests read the page at once.
beforeAll(loadEveryPage);

describe("AlphaTag", () => {
	const scrolledTo: string[] = [];

	beforeEach(() => {
		scrolledTo.length = 0;
		vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(
			function scrollIntoView(this: Element) {
				scrolledTo.push(this.id);
			},
		);
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	const openNote = async () => {
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Alpha" }));
		return user;
	};

	it("should scroll to what is missing when the visitor follows the link from another page", async () => {
		render(<App />, { initialEntries: ["/contact"] });
		const user = await openNote();

		const expectedResult = ["missing"];

		await user.click(
			await screen.findByRole("link", { name: "What is still missing" }),
		);
		await screen.findByRole("heading", { name: "What is still missing" });
		const result = scrolledTo;

		expect(result).toEqual(expectedResult);
	});

	it("should scroll again when the visitor follows the link on the same address", async () => {
		render(<App />, { initialEntries: ["/about#missing"] });
		const user = await openNote();

		const expectedResult = ["missing", "missing"];

		await user.click(
			await screen.findByRole("link", { name: "What is still missing" }),
		);
		const result = scrolledTo;

		expect(result).toEqual(expectedResult);
	});

	it("should close the note and move the focus to the section when the visitor follows its link", async () => {
		render(<App />, { initialEntries: ["/contact"] });
		const user = await openNote();

		const expectedResult = { noteIsOpen: false, focusIsOn: "missing" };

		await user.click(
			await screen.findByRole("link", { name: "What is still missing" }),
		);

		await waitFor(() =>
			expect({
				noteIsOpen: screen.queryByText("Arkadic is in alpha") !== null,
				focusIsOn: document.activeElement?.id,
			}).toEqual(expectedResult),
		);
	});

	it("should open the feedback panel when the visitor sends feedback from the note", async () => {
		render(<App />, { initialEntries: ["/contact"] });
		const user = await openNote();

		const expectedResult = "Your feedback summary";

		const note = await screen.findByRole("dialog");
		await user.click(
			within(note).getByRole("button", { name: "Send feedback" }),
		);
		const result = await screen.findByRole("dialog", { name: expectedResult });

		expect(result).toHaveAccessibleName(expectedResult);
	});
});
