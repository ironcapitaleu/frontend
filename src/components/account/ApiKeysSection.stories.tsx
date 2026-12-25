import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import { FailedApiKeyRequest, MissingApiAccess } from "@/lib/apiKeys/errors";
import type { ApiKey, ApiKeyGateway } from "@/lib/apiKeys/gateway";
import { failSlowly } from "../../test/failSlowly";
import { alwaysFailingApiKeys } from "../../test/fixtures/apiKeys/always-failing";
import { inMemoryApiKeys } from "../../test/fixtures/apiKeys/in-memory";
import {
	fakeActiveKey,
	fakeRevokedKey,
} from "../../test/fixtures/apiKeys/keys";
import { ApiKeysSection } from "./ApiKeysSection";

const activeKeys: ApiKey[] = [
	fakeActiveKey,
	{
		...fakeActiveKey,
		id: "key-4",
		name: "Research notebook",
		prefix: "ak_live_b72e",
		lastUsedAt: null,
	},
];
const fullAccount = Array.from({ length: 7 }, (_, index) => ({
	...fakeActiveKey,
	id: `key-${index}`,
	name: `Server ${index + 1}`,
}));

function allKeys(): ApiKeyGateway {
	return inMemoryApiKeys([...activeKeys, fakeRevokedKey]);
}

/** Creates the gateway on each mount, so a story that changes it can run again. */
function WithNewGateway({ create }: { create: () => ApiKeyGateway }) {
	const [gateway] = useState(create);
	return <ApiKeysSection gateway={gateway} />;
}

/** Makes each load after the first wait until the dialog is closed. */
function withSlowReload(working: ApiKeyGateway): ApiKeyGateway {
	let loads = 0;
	return {
		...working,
		listKeys: async () => {
			loads += 1;
			while (loads > 1 && screen.queryByRole("alertdialog")) {
				await new Promise((done) => setTimeout(done, 50));
			}
			return working.listKeys();
		},
	};
}

/** A gateway that revokes the key and then reports a failure. */
function failingAfterRevocation(): ApiKeyGateway {
	const working = withSlowReload(inMemoryApiKeys(activeKeys));
	return {
		...working,
		revokeKey: async (id) => {
			await working.revokeKey(id);
			throw new FailedApiKeyRequest();
		},
	};
}

/** A gateway whose second load fails. */
function failingReload(): ApiKeyGateway {
	const working = inMemoryApiKeys(activeKeys);
	let loads = 0;
	return {
		...working,
		listKeys: () => {
			loads += 1;
			return (loads === 2 ? alwaysFailingApiKeys() : working).listKeys();
		},
	};
}

/** A gateway with room for one more key. */
function slowReloadOfFullAccount(): ApiKeyGateway {
	return withSlowReload(inMemoryApiKeys([fakeActiveKey], 2));
}

/** Like {@link slowReloadOfFullAccount}, but the creation reports a failure. */
function failingAfterCreation(): ApiKeyGateway {
	const working = slowReloadOfFullAccount();
	return {
		...working,
		createKey: async (name) => {
			await working.createKey(name);
			throw new FailedApiKeyRequest();
		},
	};
}

/**
 * The API keys of an account. Every key and every limit here is made up. The
 * section reads and changes the keys through the `gateway` prop.
 */
const meta: Meta<typeof ApiKeysSection> = {
	title: "Components/Account/ApiKeysSection",
	component: ApiKeysSection,
	tags: ["autodocs"],
	args: { gateway: allKeys() },
	decorators: [
		(Story) => (
			<div className="max-w-3xl">
				<Story />
				<Toaster />
			</div>
		),
	],
};

export default meta;
type Story = StoryObj<typeof ApiKeysSection>;

/** Two active keys and one revoked key. */
export const Default: Story = {
	render: () => <WithNewGateway create={allKeys} />,
};

/** On a phone, the first characters and the last use stand under the name. */
export const Mobile: Story = {
	render: () => <WithNewGateway create={allKeys} />,
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** An account that revoked its only key. */
export const NoActiveKey: Story = {
	args: { gateway: inMemoryApiKeys([fakeRevokedKey]) },
};

/** An account with no key. */
export const Empty: Story = { args: { gateway: inMemoryApiKeys([]) } };

/** The account holds as many active keys as the backend allows. */
export const LimitReached: Story = {
	args: { gateway: inMemoryApiKeys(fullAccount, fullAccount.length) },
};

/** During the load, rows hold the place of the keys. */
export const Loading: Story = {
	args: {
		gateway: { ...inMemoryApiKeys(), listKeys: () => new Promise(() => {}) },
	},
	play: async ({ canvasElement }) => {
		const expectedResult = "Loading the API keys";

		const result = within(canvasElement).getByRole("status");

		await expect(result).toHaveAccessibleName(expectedResult);
	},
};

/** The keys did not load. */
export const Failed: Story = { args: { gateway: alwaysFailingApiKeys() } };

/** The plan of the account has no API calls. */
export const NoApiAccess: Story = {
	args: { gateway: alwaysFailingApiKeys(new MissingApiAccess()) },
};

/** The button at the end shows the revoked keys. */
export const RevokedKeysShown: Story = {
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = { isOpen: true, showsDay: true };

		await userEvent.click(
			await canvas.findByRole("button", { name: "Show 1 revoked key" }),
		);
		const table = canvas.getByRole("table", { name: "Revoked API keys" });
		const result = {
			// A role query also finds a table inside an inert element.
			isOpen: table.closest("[inert]") === null,
			showsDay: table.textContent?.includes("5 Oct 2026"),
		};

		await expect(result).toEqual(expectedResult);
	},
};

const askToCreate = async (canvasElement: HTMLElement) => {
	const button = await within(canvasElement).findByRole("button", {
		name: "Create key",
	});
	await userEvent.click(button);
	return within(await screen.findByRole("alertdialog"));
};

/** The new key fills the account, and the list arrives after the dialog closes. */
export const LastKeyCreated: Story = {
	render: () => <WithNewGateway create={slowReloadOfFullAccount} />,
	play: async ({ canvasElement }) => {
		const dialog = await askToCreate(canvasElement);
		await userEvent.type(dialog.getByRole("textbox"), "Server{Enter}");

		await userEvent.click(
			await dialog.findByRole("button", { name: "I stored the key" }),
		);
		await within(canvasElement).findByText(/^You have 2 active keys/);
		const result = canvasElement.querySelector("section");

		await waitFor(() => expect(result).toHaveFocus());
	},
};

/** "Cancel" after an earlier creation puts the focus back on the button. */
export const CanceledAfterCreation: Story = {
	render: () => <WithNewGateway create={() => inMemoryApiKeys(activeKeys)} />,
	play: async ({ canvasElement }) => {
		const first = await askToCreate(canvasElement);
		await userEvent.type(first.getByRole("textbox"), "Server{Enter}");
		await userEvent.click(
			await first.findByRole("button", { name: "I stored the key" }),
		);
		await waitFor(() => {
			if (screen.queryByRole("alertdialog")) throw new Error("still open");
		});
		const second = await askToCreate(canvasElement);

		await userEvent.click(second.getByRole("button", { name: "Cancel" }));
		const result = within(canvasElement).getByText("Create key");

		await waitFor(() => expect(result).toHaveFocus());
	},
};

/** The failed request did create the last key, and the list arrives after "Cancel". */
export const CreatedDespiteFailure: Story = {
	render: () => <WithNewGateway create={failingAfterCreation} />,
	play: async ({ canvasElement }) => {
		const dialog = await askToCreate(canvasElement);
		await userEvent.type(dialog.getByRole("textbox"), "Server{Enter}");
		await dialog.findByRole("alert");

		await userEvent.click(dialog.getByRole("button", { name: "Cancel" }));
		await within(canvasElement).findByText(/^You have 2 active keys/);
		const result = canvasElement.querySelector("section");

		await waitFor(() => expect(result).toHaveFocus());
	},
};

const askToRevoke = async (
	canvasElement: HTMLElement,
	name = "Data export",
) => {
	await userEvent.click(
		await within(canvasElement).findByRole("button", {
			name: `Revoke ${name}`,
		}),
	);
	return screen.findByRole("alertdialog");
};

/** The dialog asks before a revocation. */
export const RevokeAsked: Story = {
	render: () => <WithNewGateway create={allKeys} />,
	play: async ({ canvasElement }) => {
		const expectedResult = "Revoke “Data export”?";

		const result = await askToRevoke(canvasElement);

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The revocation runs, so nothing closes the dialog. */
export const Revoking: Story = {
	args: {
		gateway: {
			...inMemoryApiKeys(activeKeys),
			revokeKey: () => new Promise(() => {}),
		},
	},
	play: async ({ canvasElement }) => {
		const dialog = within(await askToRevoke(canvasElement));

		await userEvent.click(dialog.getByRole("button", { name: "Revoke key" }));
		const result = await dialog.findByRole("button", { name: "Revoking…" });

		await expect(result).toHaveAttribute("aria-disabled", "true");
	},
};

/** The revocation fails, and the button still has the focus. */
export const KeepsFocusAfterFailedRevocation: Story = {
	args: {
		gateway: { ...inMemoryApiKeys(activeKeys), revokeKey: () => failSlowly() },
	},
	play: async ({ canvasElement }) => {
		const dialog = within(await askToRevoke(canvasElement));

		await userEvent.click(dialog.getByRole("button", { name: "Revoke key" }));
		await dialog.findByRole("alert");
		const result = dialog.getByRole("button", { name: "Revoke key" });

		await expect(result).toHaveFocus();
	},
};

/** The key is revoked, and the focus is on the section. */
export const Revoked: Story = {
	render: () => <WithNewGateway create={() => inMemoryApiKeys(activeKeys)} />,
	play: async ({ canvasElement }) => {
		const dialog = within(await askToRevoke(canvasElement));

		await userEvent.click(dialog.getByRole("button", { name: "Revoke key" }));
		await within(canvasElement).findByText("Show 1 revoked key");
		const result = canvasElement.querySelector("section");

		await waitFor(() => expect(result).toHaveFocus());
	},
};

/** "Cancel" puts the focus back on the button of the key. */
export const RevokeCanceled: Story = {
	play: async ({ canvasElement }) => {
		const dialog = within(await askToRevoke(canvasElement));

		await userEvent.click(dialog.getByRole("button", { name: "Cancel" }));
		const result = within(canvasElement).getByLabelText("Revoke Data export");

		await waitFor(() => expect(result).toHaveFocus());
	},
};

const revokeKey = fn(inMemoryApiKeys(activeKeys).revokeKey);

/** The user cancels and presses Enter while the dialog closes. No key is revoked. */
export const EnterIgnoredAfterCancel: Story = {
	args: { gateway: { ...inMemoryApiKeys(activeKeys), revokeKey } },
	play: async ({ canvasElement }) => {
		revokeKey.mockClear();
		const expectedResult = { buttonFocused: true, requests: 0 };
		const dialog = within(await askToRevoke(canvasElement));
		const button = dialog.getByRole("button", { name: "Revoke key" });
		// The dialog moves the focus one frame after it opens.
		await waitFor(() => {
			const cancel = dialog.getByRole("button", { name: "Cancel" });
			if (document.activeElement !== cancel) throw new Error("no focus yet");
		});

		await userEvent.tab();
		await userEvent.keyboard("{Escape}");
		const buttonFocused = document.activeElement === button;
		await userEvent.keyboard("{Enter}");
		const result = { buttonFocused, requests: revokeKey.mock.calls.length };

		await expect(result).toEqual(expectedResult);
	},
};

/** "Cancel" after an earlier revocation also puts the focus back on the button. */
export const CanceledAfterRevocation: Story = {
	render: () => <WithNewGateway create={() => inMemoryApiKeys(activeKeys)} />,
	play: async ({ canvasElement }) => {
		const first = within(await askToRevoke(canvasElement));
		await userEvent.click(first.getByRole("button", { name: "Revoke key" }));
		await waitFor(() => {
			if (screen.queryByRole("alertdialog")) throw new Error("still open");
		});
		const second = within(
			await askToRevoke(canvasElement, "Research notebook"),
		);

		await userEvent.click(second.getByRole("button", { name: "Cancel" }));
		const result = within(canvasElement).getByLabelText(
			"Revoke Research notebook",
		);

		await waitFor(() => expect(result).toHaveFocus());
	},
};

/** The failed request did revoke the key, and the list arrives after "Cancel". */
export const RevokedDespiteFailure: Story = {
	render: () => <WithNewGateway create={failingAfterRevocation} />,
	play: async ({ canvasElement }) => {
		const dialog = within(await askToRevoke(canvasElement));
		await userEvent.click(dialog.getByRole("button", { name: "Revoke key" }));
		await dialog.findByRole("alert");

		await userEvent.click(dialog.getByRole("button", { name: "Cancel" }));
		await within(canvasElement).findByText("Show 1 revoked key");
		const result = canvasElement.querySelector("section");

		await waitFor(() => expect(result).toHaveFocus());
	},
};

/** The load after a revocation failed, so the list can be out of date. */
export const ReloadFailed: Story = {
	render: () => <WithNewGateway create={failingReload} />,
	play: async ({ canvasElement }) => {
		const dialog = within(await askToRevoke(canvasElement));

		const expectedResult = "This list can be out of date";

		await userEvent.click(dialog.getByRole("button", { name: "Revoke key" }));
		const result = await within(canvasElement).findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};

/** The load works after "Try again", and the focus is on the section. */
export const ReloadRetried: Story = {
	render: () => <WithNewGateway create={failingReload} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const dialog = within(await askToRevoke(canvasElement));
		await userEvent.click(dialog.getByRole("button", { name: "Revoke key" }));
		await canvas.findByRole("alert");
		await waitFor(() => {
			if (screen.queryByRole("alertdialog")) throw new Error("still open");
		});

		await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
		await canvas.findByText("Show 1 revoked key");
		const result = canvasElement.querySelector("section");

		await expect(result).toHaveFocus();
	},
};

/** The revocation did not work, so the dialog stays open and says so. */
export const RevokeFailed: Story = {
	args: {
		gateway: {
			...inMemoryApiKeys(activeKeys),
			revokeKey: alwaysFailingApiKeys().revokeKey,
		},
	},
	play: async ({ canvasElement }) => {
		const dialog = within(await askToRevoke(canvasElement));

		const expectedResult = "The request did not work. Try again.";

		await userEvent.click(dialog.getByRole("button", { name: "Revoke key" }));
		const result = await dialog.findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};
