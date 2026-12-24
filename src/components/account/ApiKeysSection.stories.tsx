import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, within } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import { MissingApiAccess } from "@/lib/apiKeys/errors";
import type { ApiKey } from "@/lib/apiKeys/gateway";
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
const fullAccount = Array.from({ length: 10 }, (_, index) => ({
	...fakeActiveKey,
	id: `key-${index}`,
	name: `Server ${index + 1}`,
}));

/**
 * The API keys of an account. Every key and every limit here is made up. The
 * section reads and changes the keys through the `gateway` prop.
 */
const meta: Meta<typeof ApiKeysSection> = {
	title: "Components/Account/ApiKeysSection",
	component: ApiKeysSection,
	tags: ["autodocs"],
	args: { gateway: inMemoryApiKeys([...activeKeys, fakeRevokedKey]) },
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
export const Default: Story = {};

/** On a phone, the first characters and the last use stand under the name. */
export const Mobile: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** An account that revoked its only key. */
export const NoActiveKey: Story = {
	args: { gateway: inMemoryApiKeys([fakeRevokedKey]) },
};

/** An account with no key. */
export const Empty: Story = { args: { gateway: inMemoryApiKeys([]) } };

/** Ten active keys, where the backend allows ten. */
export const LimitReached: Story = {
	args: { gateway: inMemoryApiKeys(fullAccount, fullAccount.length) },
};

/** During the load, rows hold the place of the keys. */
export const Loading: Story = {
	args: {
		gateway: { ...inMemoryApiKeys(), listKeys: () => new Promise(() => {}) },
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

const askToRevoke = async (canvasElement: HTMLElement) => {
	await userEvent.click(
		await within(canvasElement).findByRole("button", {
			name: "Revoke Data export",
		}),
	);
	return screen.findByRole("alertdialog");
};

/** The dialog asks before a revocation. */
export const RevokeAsked: Story = {
	play: async ({ canvasElement }) => {
		const expectedResult = "Revoke “Data export”?";

		const result = await askToRevoke(canvasElement);

		await expect(result).toHaveTextContent(expectedResult);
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
