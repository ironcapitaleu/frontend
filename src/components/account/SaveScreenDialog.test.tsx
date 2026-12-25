import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import type { ScreenSettings } from "../../lib/savedItems/screenSettings";
import { alwaysFailingSavedItems } from "../../test/fixtures/savedItems/always-failing";
import { inMemorySavedItems } from "../../test/fixtures/savedItems/in-memory";
import { losingFirstAnswerSavedItems } from "../../test/fixtures/savedItems/losing-first-answer";
import { fakeScreenSettings } from "../../test/fixtures/savedItems/settings";
import { render, screen, waitFor } from "../../test/render";
import { SaveScreenDialog } from "./SaveScreenDialog";

const open = async (
	gateway = inMemorySavedItems(),
	settings = fakeScreenSettings,
) => {
	const user = userEvent.setup();
	render(
		<SaveScreenDialog
			gateway={gateway}
			settings={settings}
			onRestore={() => {}}
		/>,
	);
	await user.click(screen.getByRole("button", { name: "Save screen" }));
	return { user, field: await screen.findByRole("textbox", { name: "Name" }) };
};

const waitUntilClosed = () =>
	waitFor(() => {
		if (screen.queryByRole("alertdialog")) throw new Error("still open");
	});

describe("SaveScreenDialog", () => {
	it("should save the settings under the trimmed name when the user submits", async () => {
		const gateway = inMemorySavedItems();
		const { user, field } = await open(gateway);

		const expectedResult = [
			{ name: "Profitable", settings: fakeScreenSettings },
		];

		await user.type(field, " Profitable {Enter}");
		await waitUntilClosed();
		const result = (await gateway.listScreens()).map(({ name, settings }) => ({
			name,
			settings,
		}));

		expect(result).toEqual(expectedResult);
	});

	it("should hold one screen with the last name when the answer of the first try got lost", async () => {
		const gateway = losingFirstAnswerSavedItems();
		const { user, field } = await open(gateway);
		await user.type(field, "Old{Enter}");
		await screen.findByRole("alert");

		const expectedResult = ["New"];

		await user.clear(field);
		await user.type(field, "New{Enter}");
		await waitUntilClosed();
		const result = (await gateway.listScreens()).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the name field valid when the save fails", async () => {
		const { user, field } = await open(alwaysFailingSavedItems());

		const expectedResult = "false";

		await user.type(field, "Profitable{Enter}");
		await screen.findByRole("alert");
		const result = field;

		expect(result).toHaveAttribute("aria-invalid", expectedResult);
	});

	it("should hold two screens when the user opens the dialog twice", async () => {
		const gateway = inMemorySavedItems();
		const { user, field } = await open(gateway);
		await user.type(field, "First{Enter}");
		await waitUntilClosed();

		const expectedResult = ["Second", "First"];

		await user.click(screen.getByRole("button", { name: "Save screen" }));
		await user.type(await screen.findByRole("textbox"), "Second{Enter}");
		await waitUntilClosed();
		const result = (await gateway.listScreens()).map(({ name }) => name);

		expect(result).toEqual(expectedResult);
	});

	it.each<[string, string, Partial<ScreenSettings>]>([
		[
			"Saves the columns and the sort order.",
			"no filter is set",
			{
				filters: { search: " ", ranges: { equity: { min: null, max: null } } },
			},
		],
		[
			"Saves 1 filter, the columns, and the sort order.",
			"only stopped filers are added",
			{ filters: { search: "", ranges: {} }, includeStoppedFilers: true },
		],
		[
			"Saves 2 filters, the columns, and the sort order.",
			"a search and a range are set",
			{
				filters: { search: "bank", ranges: { equity: { min: 1, max: null } } },
			},
		],
	])("should say %j when %s", async (hint, _, settings) => {
		const { field } = await open(undefined, {
			...fakeScreenSettings,
			...settings,
		});

		const expectedResult = hint;

		const result = field;

		expect(result).toHaveAccessibleDescription(expectedResult);
	});
});
