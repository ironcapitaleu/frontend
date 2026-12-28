import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DuplicateKeyName, ExceededKeyLimit } from "../../lib/apiKeys/errors";
import type { ApiKeyGateway } from "../../lib/apiKeys/gateway";
import { alwaysFailingApiKeys } from "../../test/fixtures/apiKeys/always-failing";
import {
	FAKE_MCP_URL,
	FAKE_SECRET,
	inMemoryApiKeys,
} from "../../test/fixtures/apiKeys/in-memory";
import { render, screen, waitFor } from "../../test/render";
import { CreateKeyDialog } from "./CreateKeyDialog";

const FAKE_COMMAND = `claude mcp add --transport http --scope user arkadic "${FAKE_MCP_URL}" --header "Authorization: Bearer ${FAKE_SECRET}"`;

async function submitName(
	name: string,
	{ createKey }: ApiKeyGateway = inMemoryApiKeys(),
	takenNames?: readonly string[],
) {
	render(<CreateKeyDialog onCreate={createKey} takenNames={takenNames} />);
	const user = userEvent.setup();
	await user.click(screen.getByRole("button", { name: "Create key" }));
	if (name) {
		await user.click(screen.getByRole("textbox"));
		await user.paste(name);
	}
	await user.click(screen.getByRole("button", { name: "Create key" }));
	return user;
}

describe("CreateKeyDialog", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it.each([
		["an empty name", "", "Enter a name of 1 to 100 characters."],
		["a long name", "a".repeat(101), "Enter a name of 1 to 100 characters."],
	])(
		"should ask for a valid name when the user enters %s",
		async (_, name, text) => {
			const expectedResult = text;

			await submitName(name);
			const result = screen.getByRole("alert");

			expect(result).toHaveTextContent(expectedResult);
		},
	);

	it.each([
		["the same name", "claude", "claude"],
		["the name in another case", "CLAUDE", "claude"],
		["the name with spaces at the ends", "  claude ", "claude"],
		["the name of a key with spaces at the ends", "claude", " Claude "],
	])(
		"should refuse the name at the field when the user enters %s",
		async (_, name, taken) => {
			const expectedResult =
				/You already have an active key with this name\. Choose another name\.$/;

			await submitName(name, inMemoryApiKeys(), [taken]);
			const result = screen.getByRole("textbox", { name: "Name" });

			expect(result).toHaveAccessibleDescription(expectedResult);
		},
	);

	it.each([
		["the names of the keys are not known", undefined],
		["a longer name of a key contains the name", ["claude desktop"]],
	])("should create the key when %s", async (_, takenNames) => {
		const expectedResult = "Your new key: claude";

		await submitName("claude", inMemoryApiKeys(), takenNames);
		const result = await screen.findByRole("heading", { name: /^Your new/ });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should say that the name is taken when the backend refuses it", async () => {
		const expectedResult =
			"You already have an active key with this name. Choose another name.";

		await submitName("claude", alwaysFailingApiKeys(new DuplicateKeyName()));
		const result = await screen.findByRole("alert");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should mark the field when the backend refuses the name", async () => {
		await submitName("claude", alwaysFailingApiKeys(new DuplicateKeyName()));
		await screen.findByRole("alert");
		const result = screen.getByRole("textbox", { name: "Name" });

		expect(result).toBeInvalid();
	});

	it("should say that the account is full when the backend refuses another key", async () => {
		const expectedResult =
			"Your account can hold no more active keys. Revoke one to create another.";

		await submitName("Server", alwaysFailingApiKeys(new ExceededKeyLimit()));
		const result = await screen.findByRole("alert");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should keep the full key on the screen when the user presses Escape", async () => {
		const user = await submitName("Server");
		await screen.findByText(FAKE_SECRET);

		const expectedResult = FAKE_SECRET;

		await user.keyboard("{Escape}");
		const result = screen.getByRole("alertdialog");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should ask for a name again when the dialog opens after a stored key", async () => {
		const user = await submitName("Server");
		await user.click(
			await screen.findByRole("button", { name: "I stored the key" }),
		);

		const expectedResult = "Create an API key";

		await user.click(await screen.findByRole("button", { name: "Create key" }));
		const result = screen.getByRole("alertdialog");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should focus the given element when the button is disabled while the dialog is open", async () => {
		const target = createRef<HTMLElement>();
		const dialog = (disabled: boolean) => (
			<section ref={target} tabIndex={-1} aria-label="API keys">
				<CreateKeyDialog
					disabled={disabled}
					onCreate={inMemoryApiKeys().createKey}
					focusAfterCreate={target}
				/>
			</section>
		);
		const { rerender } = render(dialog(false));
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Create key" }));
		rerender(dialog(true));

		const expectedResult = "API keys";

		await user.click(screen.getByRole("button", { name: "Cancel" }));
		await waitFor(() => {
			if (screen.queryByRole("alertdialog")) throw new Error("still open");
		});
		const result = document.activeElement;

		expect(result).toHaveAccessibleName(expectedResult);
	});

	it.each([
		["the key", "Copy key", FAKE_SECRET],
		["the command", "Copy command", FAKE_COMMAND],
	])(
		"should put %s on the clipboard when the user copies it",
		async (_, button, text) => {
			const user = await submitName("Server");

			const expectedResult = text;

			await user.click(await screen.findByRole("button", { name: button }));
			const result = await navigator.clipboard.readText();

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		["the key", "Copy key", ["The key is copied.", ""]],
		["the command", "Copy command", ["", "The command is copied."]],
	])(
		"should tell a screen reader that %s is copied when the user copies it",
		async (_, button, texts) => {
			const user = await submitName("Server");
			const copy = await screen.findByRole("button", { name: button });
			// A screen reader hears a change only in a region that is already there.
			const regions = [
				...screen
					.getByRole("alertdialog")
					.querySelectorAll("[aria-live=polite]"),
			];

			const expectedResult = texts;

			await user.click(copy);
			const result = regions.map((region) => region.textContent);

			expect(result).toEqual(expectedResult);
		},
	);

	it("should show only the command as copied when the user copies the key and then the command", async () => {
		const user = await submitName("Server");

		const expectedResult = ["Copy key", "Copied"];

		await user.click(await screen.findByRole("button", { name: "Copy key" }));
		await user.click(screen.getByRole("button", { name: "Copy command" }));
		const result = screen
			.getAllByRole("button", { name: /^(Copy|Copied)/ })
			.map((button) => button.textContent);

		expect(result).toEqual(expectedResult);
	});

	it("should show how to remove an older connection when a key is created", async () => {
		await submitName("Server");

		const expectedResult =
			"If this computer already has the connection, first run claude mcp remove --scope user arkadic.";

		await screen.findByText(FAKE_COMMAND);
		const result = screen.getByRole("alertdialog");

		expect(result).toHaveTextContent(expectedResult);
	});

	it.each([
		["key", "Copy key"],
		["command", "Copy command"],
	])(
		"should ask the user to copy the %s by hand when the clipboard refuses",
		async (subject, button) => {
			const user = await submitName("Server");
			vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
				new Error("denied"),
			);

			const expectedResult = `The copy did not work. Select the ${subject} and copy it yourself.`;

			await user.click(await screen.findByRole("button", { name: button }));
			const result = await screen.findByRole("alert");

			expect(result).toHaveTextContent(expectedResult);
		},
	);

	it("should save the key as a variable in arkadic.env when the user downloads the file", async () => {
		const files: Blob[] = [];
		URL.createObjectURL = (file) => {
			files.push(file as Blob);
			return "blob:key";
		};
		URL.revokeObjectURL = () => {};
		const names: string[] = [];
		vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
			this: HTMLAnchorElement,
		) {
			names.push(this.download);
		});
		const user = await submitName("Server");

		const expectedResult = {
			name: "arkadic.env",
			text: `ARKADIC_API_KEY=${FAKE_SECRET}\n`,
		};

		await user.click(
			await screen.findByRole("button", { name: "Download .env file" }),
		);
		const result = { name: names[0], text: await files[0].text() };

		expect(result).toEqual(expectedResult);
	});
});
