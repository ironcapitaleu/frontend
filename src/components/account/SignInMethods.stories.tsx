import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import type { ProviderConnectionGateway } from "@/hooks/useProviderConnections";
import { FailedAuthRequest } from "@/lib/auth/errors";
import {
	fakeGoogleConnection,
	inMemoryConnections,
} from "../../test/fixtures/auth/in-memory-connections";
import { SignInMethods } from "./SignInMethods";

const RETURN_TO = "https://arkadic.test/account/profile";

/** Creates the gateway on each mount, so a story that changes it can run again. */
function WithNewGateway({
	create,
	email,
	returnTo,
}: {
	create: () => ProviderConnectionGateway;
	email: string;
	returnTo: string;
}) {
	const [gateway] = useState(create);
	return <SignInMethods gateway={gateway} email={email} returnTo={returnTo} />;
}

/** A gateway whose first load fails. */
function failingFirstLoad(): ProviderConnectionGateway {
	const working = inMemoryConnections();
	let loads = 0;
	return {
		...working,
		getProviderConnections: async () => {
			loads += 1;
			if (loads === 1) throw new FailedAuthRequest();
			return working.getProviderConnections();
		},
	};
}

/**
 * The sign-in methods of an account. Every address here is made up. The card reads
 * and changes the accounts through the `gateway` prop.
 */
const meta: Meta<typeof SignInMethods> = {
	title: "Components/Account/SignInMethods",
	component: SignInMethods,
	tags: ["autodocs"],
	args: {
		gateway: inMemoryConnections(),
		email: "investor@arkadic.test",
		returnTo: RETURN_TO,
	},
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
type Story = StoryObj<typeof SignInMethods>;

/** Google is connected, and GitHub is not. */
export const Default: Story = {
	render: (args) => (
		<WithNewGateway {...args} create={() => inMemoryConnections()} />
	),
};

/** On a phone, a long address breaks, and the buttons keep their size. */
export const Mobile: Story = {
	args: {
		gateway: inMemoryConnections([
			{
				...fakeGoogleConnection,
				email: "a.very.long.address.of.an.investor@research.arkadic.test",
			},
		]),
	},
	globals: { viewport: { value: "mobile1", isRotated: false } },
};

/** The email of the user comes from Google alone, so Google has no button. */
export const NotRemovable: Story = {
	args: {
		gateway: inMemoryConnections([
			{ ...fakeGoogleConnection, removable: false },
		]),
	},
	play: async ({ canvas }) => {
		const expectedResult = null;

		await canvas.findByText(/You cannot disconnect it/);
		const result = canvas.queryByRole("button", { name: /Disconnect/ });

		await expect(result).toBe(expectedResult);
	},
};

/** Two Google accounts sign the user in, and GitHub gave no address. */
export const SeveralAccounts: Story = {
	args: {
		gateway: inMemoryConnections([
			fakeGoogleConnection,
			{
				...fakeGoogleConnection,
				id: "google-2",
				email: "second@arkadic.test",
			},
			{
				id: "github-1",
				provider: "github",
				email: null,
				removable: true,
			},
		]),
	},
	play: async ({ canvas }) => {
		const expectedResult = [
			"Disconnect Google, investor@arkadic.test",
			"Disconnect Google, second@arkadic.test",
			"Disconnect GitHub",
		];

		const buttons = await canvas.findAllByRole("button");
		const result = buttons.map((button) => button.getAttribute("aria-label"));

		await expect(result).toEqual(expectedResult);
	},
};

/** The accounts load. The email code shows at once. */
export const Loading: Story = {
	args: {
		gateway: {
			...inMemoryConnections(),
			getProviderConnections: () => new Promise(() => {}),
		},
	},
};

/** The accounts did not load. */
export const Failed: Story = {
	args: {
		gateway: {
			...inMemoryConnections(),
			getProviderConnections: async () => {
				throw new FailedAuthRequest();
			},
		},
	},
};

/** "Try again" loads the accounts after a failure. */
export const LoadsAgain: Story = {
	render: (args) => <WithNewGateway {...args} create={failingFirstLoad} />,
	play: async ({ canvas }) => {
		await userEvent.click(
			await canvas.findByRole("button", { name: "Try again" }),
		);

		await expect(
			await canvas.findByRole("button", { name: /Disconnect Google/ }),
		).toBeVisible();
	},
};

/** "Disconnect" removes the account, and the row offers "Connect". */
export const Disconnects: Story = {
	...Default,
	play: async ({ canvas }) => {
		await userEvent.click(
			await canvas.findByRole("button", { name: /Disconnect Google/ }),
		);

		await expect(
			await canvas.findByRole("button", { name: "Connect Google" }),
		).toBeVisible();
	},
};

/** The focus stays in the card after "Disconnect", because the button goes away. */
export const KeepsFocus: Story = {
	...Default,
	play: async ({ canvas }) => {
		await userEvent.click(
			await canvas.findByRole("button", { name: /Disconnect Google/ }),
		);
		await canvas.findByRole("button", { name: "Connect Google" });
		const section = canvas.getByRole("region", { name: "Sign-in methods" });

		await waitFor(() => expect(section).toHaveFocus());
	},
};

/** A message names the account that "Disconnect" removed. */
export const ReportsDisconnect: Story = {
	render: (args) => (
		<WithNewGateway
			{...args}
			create={() =>
				inMemoryConnections([
					{ id: "github-1", provider: "github", email: null, removable: true },
				])
			}
		/>
	),
	play: async ({ canvas }) => {
		await userEvent.click(
			await canvas.findByRole("button", { name: "Disconnect GitHub" }),
		);

		const message = await screen.findByText("GitHub is disconnected.");

		// The message fades in.
		await waitFor(() => expect(message).toBeVisible());
	},
};

/** A failed "Disconnect" shows its reason, and the account stays. */
export const DisconnectFails: Story = {
	args: {
		gateway: {
			...inMemoryConnections(),
			disconnectProvider: async () => ({ error: new FailedAuthRequest() }),
		},
	},
	play: async ({ canvas }) => {
		await userEvent.click(
			await canvas.findByRole("button", { name: /Disconnect Google/ }),
		);

		await expect(await canvas.findByRole("alert")).toHaveTextContent(
			"The sign-in service did not answer. Try again.",
		);
	},
};

const connectProvider = fn(async () => ({ error: null }));

/** "Connect" sends the user to the provider, with the URL to return to. */
export const Connects: Story = {
	args: { gateway: { ...inMemoryConnections(), connectProvider } },
	play: async ({ canvas }) => {
		connectProvider.mockClear();
		const expectedArgs = ["github", RETURN_TO];

		await userEvent.click(
			await canvas.findByRole("button", { name: "Connect GitHub" }),
		);

		await expect(connectProvider).toHaveBeenCalledWith(...expectedArgs);
	},
};
