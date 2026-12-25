import userEvent from "@testing-library/user-event";
import { useRef } from "react";
import { describe, expect, it } from "vitest";

import { Toaster } from "../components/ui/sonner";
import { render, screen, waitFor } from "../test/render";
import { type UndoableList, useUndoableRemoval } from "./useUndoableRemoval";

type Options = Partial<UndoableList<string>>;

/** Offers a removal of the item, and another change that closes its toast first. */
function List({ item, options }: { item: string; options: Options }) {
	const section = useRef<HTMLElement>(null);
	const { removeItem, closeToast } = useUndoableRemoval<string>({
		section,
		idOf: (id) => id,
		nameOf: (name) => name,
		removed: "deleted",
		remove: async () => true,
		restore: async () => true,
		...options,
	});
	return (
		<section ref={section} tabIndex={-1}>
			<button
				type="button"
				onClick={(event) => removeItem(item, event.currentTarget)}
			>
				Delete
			</button>
			<button type="button" onClick={() => closeToast(item)}>
				Change
			</button>
		</section>
	);
}

/** Toasts outlive a test, so each test names its own item. */
const deleteItem = async (item: string, options: Options = {}) => {
	render(
		<>
			<List item={item} options={options} />
			<Toaster />
		</>,
	);
	await userEvent.click(screen.getByRole("button", { name: "Delete" }));
	return screen.findByText(new RegExp(`^${item} `));
};

describe("useUndoableRemoval", () => {
	it.each([
		["is deleted", "works", "Item A", true],
		["was not deleted", "fails", "Item B", false],
	])(
		"should say that the item %s when the deletion %s",
		async (ending, _, item, isRemoved) => {
			const expectedResult = `${item} ${ending}.`;

			const result = await deleteItem(item, { remove: async () => isRemoved });

			expect(result).toHaveTextContent(expectedResult);
		},
	);

	it("should offer no Undo when the item cannot be restored", async () => {
		const expectedResult = null;

		await deleteItem("Item C", { canRestore: () => false });
		const result = screen.queryByRole("button", { name: "Undo" });

		expect(result).toBe(expectedResult);
	});

	it("should close the toast of the item when the caller asks for it", async () => {
		await deleteItem("Item D", { remove: async () => false });

		const expectedResult = null;

		await userEvent.click(screen.getByRole("button", { name: "Change" }));
		await waitFor(() => {
			if (screen.queryByText("Item D was not deleted.")) {
				throw new Error("still open");
			}
		});
		const result = screen.queryByRole("button", { name: "Try again" });

		expect(result).toBe(expectedResult);
	});
});
