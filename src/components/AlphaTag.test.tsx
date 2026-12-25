import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import App from "../App";
import { render, screen, waitFor } from "../test/render";

describe("AlphaTag", () => {
	const scrolledTo: string[] = [];

	beforeEach(() => {
		scrolledTo.length = 0;
		// jsdom has no layout, so it has no `scrollIntoView`.
		Element.prototype.scrollIntoView = function scrollIntoView() {
			scrolledTo.push(this.id);
		};
	});

	afterEach(() => {
		Reflect.deleteProperty(Element.prototype, "scrollIntoView");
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

	it("should close the note when the visitor follows its link", async () => {
		render(<App />, { initialEntries: ["/contact"] });
		const user = await openNote();

		await user.click(
			await screen.findByRole("link", { name: "What is still missing" }),
		);

		await waitFor(() =>
			expect(screen.queryByText("Arkadic is in alpha")).toBeNull(),
		);
	});

	it("should open the feedback panel when the visitor sends feedback from the note", async () => {
		render(<App />, { initialEntries: ["/contact"] });
		const user = await openNote();

		const expectedResult = "Your feedback summary";

		const note = await screen.findByRole("dialog");
		await user.click(
			Array.from(note.querySelectorAll("button")).find(
				(button) => button.textContent === "Send feedback",
			) as HTMLButtonElement,
		);
		const result = await screen.findByRole("dialog", { name: expectedResult });

		expect(result).toHaveAccessibleName(expectedResult);
	});
});
