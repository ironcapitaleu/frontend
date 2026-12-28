import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	expect,
	fn,
	screen,
	spyOn,
	userEvent,
	waitFor,
	within,
} from "storybook/test";

import type { ApiKeyGateway } from "../../lib/apiKeys/gateway";
import { alwaysFailingApiKeys } from "../../test/fixtures/apiKeys/always-failing";
import { inMemoryApiKeys } from "../../test/fixtures/apiKeys/in-memory";
import { CreateKeyDialog } from "./CreateKeyDialog";

/** Creates the key in an account without keys, so each story can use the same name. */
const createInNewAccount: ApiKeyGateway["createKey"] = (name) =>
	inMemoryApiKeys([]).createKey(name);

/**
 * The dialog that creates an API key and shows the full key once. The key here
 * is made up.
 */
const meta: Meta<typeof CreateKeyDialog> = {
	title: "Components/Account/CreateKeyDialog",
	component: CreateKeyDialog,
	tags: ["autodocs"],
	args: { onCreate: createInNewAccount },
};

export default meta;
type Story = StoryObj<typeof CreateKeyDialog>;

const open = async (canvasElement: HTMLElement) => {
	await userEvent.click(
		within(canvasElement).getByRole("button", { name: "Create key" }),
	);
	return within(await screen.findByRole("alertdialog"));
};

const submitName = async (canvasElement: HTMLElement, name: string) => {
	const dialog = await open(canvasElement);
	await userEvent.type(dialog.getByRole("textbox"), `${name}{Enter}`);
	return dialog;
};

/** The button of an account that can hold another key. */
export const Default: Story = {};

/** The button of an account that can hold no more active keys. */
export const Disabled: Story = { args: { disabled: true } };

/** The first step asks for a name, and the field has the focus. */
export const NameAsked: Story = {
	play: async ({ canvasElement }) => {
		const dialog = await open(canvasElement);

		const result = dialog.getByRole("textbox", { name: "Name" });

		// The dialog moves the focus one frame after it opens.
		await waitFor(() => expect(result).toHaveFocus());
	},
};

/** The name is empty, so the field shows an error. */
export const NameRefused: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "Enter a name of 1 to 100 characters.";

		const dialog = await submitName(canvasElement, "");
		const result = await dialog.findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** Another active key has the name. The error is part of the description of the field. */
export const NameTaken: Story = {
	args: { takenNames: ["Data export"] },
	play: async ({ canvasElement }) => {
		const expectedResult =
			"Name the place that uses the key. 1 to 100 characters. You already have an active key with this name. Choose another name.";

		const dialog = await submitName(canvasElement, "Data export");
		const result = dialog.getByRole("textbox", { name: "Name" });

		await expect(result).toHaveAccessibleDescription(expectedResult);
	},
};

const createKey = fn(createInNewAccount);

/** The user cancels and presses Enter while the dialog closes. No key is created. */
export const EnterIgnoredAfterCancel: Story = {
	args: { onCreate: createKey },
	play: async ({ canvasElement }) => {
		createKey.mockClear();
		const expectedResult = { fieldFocused: true, requests: 0 };
		const dialog = await open(canvasElement);
		const field = dialog.getByRole("textbox");

		await userEvent.type(field, "Data export{Escape}");
		const fieldFocused = document.activeElement === field;
		await userEvent.keyboard("{Enter}");
		const result = { fieldFocused, requests: createKey.mock.calls.length };

		await expect(result).toEqual(expectedResult);
	},
};

/** The creation runs, so nothing closes the dialog. */
export const Creating: Story = {
	args: { onCreate: () => new Promise(() => {}) },
	play: async ({ canvasElement }) => {
		const dialog = await submitName(canvasElement, "Data export");

		const result = await dialog.findByRole("button", { name: "Creating…" });

		await expect(result).toHaveAttribute("aria-disabled", "true");
	},
};

/** The creation did not work. */
export const CreationFailed: Story = {
	args: { onCreate: alwaysFailingApiKeys().createKey },
	play: async ({ canvasElement }) => {
		const expectedResult = "look for the new key in the list";

		const dialog = await submitName(canvasElement, "Data export");
		const result = await dialog.findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The second step shows the full key once, and the command that connects Claude Code. */
export const KeyShown: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "Your new key: Data export";

		const dialog = await submitName(canvasElement, "Data export");
		const result = await dialog.findByRole("heading", { name: /^Your new/ });

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The dialog keeps the second step while it fades out. */
export const KeyStored: Story = {
	play: async ({ canvasElement }) => {
		let hasShownForm = false;
		const observer = new MutationObserver(() => {
			if (screen.queryByRole("textbox")) hasShownForm = true;
		});
		const dialog = await submitName(canvasElement, "Data export");
		const stored = await dialog.findByRole("button", {
			name: "I stored the key",
		});

		const expectedResult = false;

		observer.observe(document.body, { childList: true, subtree: true });
		await userEvent.click(stored);
		await waitFor(() => {
			if (screen.queryByRole("alertdialog")) throw new Error("still open");
		});
		observer.disconnect();
		const result = hasShownForm;

		await expect(result).toBe(expectedResult);
	},
};

/** The second step on a phone. */
export const KeyShownOnPhone: Story = {
	...KeyShown,
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** The user copies the command, and the button of the key stays as it is. */
export const CommandCopied: Story = {
	beforeEach: () => {
		const accepted = spyOn(
			navigator.clipboard,
			"writeText",
		).mockResolvedValue();
		return () => accepted.mockRestore();
	},
	play: async ({ canvasElement }) => {
		const expectedResult = ["Copy key", "Download .env file", "Copied"];

		const dialog = await submitName(canvasElement, "Data export");
		await userEvent.click(
			await dialog.findByRole("button", { name: "Copy command" }),
		);
		await dialog.findByRole("button", { name: "Copied" });
		const result = dialog
			.getAllByRole("button")
			.map((button) => button.textContent)
			.slice(0, 3);

		await expect(result).toEqual(expectedResult);
	},
};

/** The browser refuses the clipboard, so the user copies the key by hand. */
export const CopyFailed: Story = {
	beforeEach: () => {
		const refused = spyOn(navigator.clipboard, "writeText").mockRejectedValue(
			new Error("denied"),
		);
		return () => refused.mockRestore();
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "The copy did not work.";

		const dialog = await submitName(canvasElement, "Data export");
		await userEvent.click(
			await dialog.findByRole("button", { name: "Copy key" }),
		);
		const result = await dialog.findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** On a short screen, such as a laptop at 200% zoom, the dialog scrolls. */
export const CopyFailedOnShortScreen: Story = {
	...CopyFailed,
	parameters: {
		viewport: {
			options: {
				short: {
					name: "Short screen",
					styles: { width: "640px", height: "320px" },
				},
			},
		},
	},
	globals: { viewport: { value: "short", isRotated: false } },
	play: async ({ canvasElement }) => {
		const dialog = await submitName(canvasElement, "Data export ".repeat(8));
		await userEvent.click(
			await dialog.findByRole("button", { name: "Copy key" }),
		);
		await userEvent.click(dialog.getByRole("button", { name: "Copy command" }));
		await waitFor(() => {
			if (dialog.getAllByRole("alert").length < 2) throw new Error("one alert");
		});

		const button = await dialog.findByRole("button", {
			name: "I stored the key",
		});
		button.scrollIntoView({ block: "end" });
		const result = button.getBoundingClientRect().bottom;

		await expect(result).toBeLessThanOrEqual(window.innerHeight);
	},
};
