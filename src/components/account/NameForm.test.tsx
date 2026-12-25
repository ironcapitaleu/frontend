import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { render, screen } from "../../test/render";
import { AlertDialog, AlertDialogContent } from "../ui/alert-dialog";
import { NameForm } from "./NameForm";

/** The form in a dialog that stays, as it does while it closes. */
const formInDialog = (open: boolean) => (
	<AlertDialog open>
		<AlertDialogContent>
			<NameForm
				title="Name this list"
				submitLabel={{ idle: "Save", pending: "Saving…" }}
				open={open}
				pending={false}
				requestError={null}
				onSubmit={() => {}}
			/>
		</AlertDialogContent>
	</AlertDialog>
);

describe("NameForm", () => {
	it("should drop the error of the name when the dialog opens again while it closes", async () => {
		const { rerender } = render(formInDialog(true));
		await userEvent.click(screen.getByRole("button", { name: "Save" }));
		const field = screen.getByRole("textbox", { name: "Name" });

		const expectedResult = "";

		rerender(formInDialog(false));
		rerender(formInDialog(true));
		const result = field;

		expect(result).toHaveAccessibleDescription(expectedResult);
	});
});
