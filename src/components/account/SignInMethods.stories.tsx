import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";

import { Toaster } from "@/components/ui/sonner";
import type { ProviderConnectionGateway } from "@/hooks/useProviderConnections";
import { FailedAuthRequest } from "@/lib/auth/errors";
import type { ProviderConnection } from "@/lib/auth/gateway";
import {
	failingAfterDisconnect,
	failingFirstLoadOfConnections,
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

/** A second Google account of the same user. */
const secondGoogleConnection: ProviderConnection = {
	...fakeGoogleConnection,
	id: "google-2",
	email: "second@arkadic.test",
};

/** A gateway that is offline from the first disconnection until the second reload. */
function offlineDuringDisconnect(): ProviderConnectionGateway {
	const working = inMemoryConnections();
	let loads = 0;
	return {
		...working,
		getProviderConnections: async () => {
			loads += 1;
			if (loads === 2) throw new FailedAuthRequest();
			return working.getProviderConnections();
		},
		disconnectProvider: async () => ({ error: new FailedAuthRequest() }),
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

		await canvas.findByText(/You cannot disconnect this Google account/);
		const result = canvas.queryByRole("button", { name: /Disconnect/ });

		await expect(result).toBe(expectedResult);
	},
};

/** Two Google accounts sign the user in, and GitHub gave no address. */
export const SeveralAccounts: Story = {
	args: {
		gateway: inMemoryConnections([
			fakeGoogleConnection,
			secondGoogleConnection,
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
	render: (args) => (
		<WithNewGateway {...args} create={failingFirstLoadOfConnections} />
	),
	play: async ({ canvas }) => {
		await userEvent.click(
			await canvas.findByRole("button", { name: "Try again" }),
		);

		await expect(
			await canvas.findByRole("button", { name: /Disconnect Google/ }),
		).toBeVisible();
	},
};

/** The focus moves to the card after "Try again", because the button goes away. */
export const KeepsFocusAfterRetry: Story = {
	...LoadsAgain,
	play: async ({ canvas }) => {
		await userEvent.click(
			await canvas.findByRole("button", { name: "Try again" }),
		);
		await canvas.findByRole("button", { name: /Disconnect Google/ });

		await expect(
			canvas.getByRole("region", { name: "Sign-in methods" }),
		).toHaveFocus();
	},
};

/** "Try again" also removes the message of the failed "Disconnect". */
export const ClearsError: Story = {
	render: (args) => (
		<WithNewGateway {...args} create={offlineDuringDisconnect} />
	),
	play: async ({ canvas }) => {
		const expectedResult = null;

		await userEvent.click(
			await canvas.findByRole("button", { name: /Disconnect Google/ }),
		);
		await userEvent.click(
			await canvas.findByRole("button", { name: "Try again" }),
		);
		await canvas.findByRole("button", { name: /Disconnect Google/ });
		const result = canvas.queryByRole("alert");

		await expect(result).toBe(expectedResult);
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

/** The message names the account that is gone, also if Google has another one. */
export const ReportsAddress: Story = {
	render: (args) => (
		<WithNewGateway
			{...args}
			create={() =>
				inMemoryConnections([fakeGoogleConnection, secondGoogleConnection])
			}
		/>
	),
	play: async ({ canvas }) => {
		await userEvent.click(
			await canvas.findByRole("button", {
				name: "Disconnect Google, second@arkadic.test",
			}),
		);
		const message = await screen.findByText(
			"The Google account second@arkadic.test is disconnected.",
		);

		await waitFor(() => expect(message).toBeVisible());
	},
};

/** The message names only the provider if the account has no address. */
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

/** After a failed "Disconnect", the button keeps the focus. */
export const KeepsFocusAfterFailure: Story = {
	args: {
		gateway: {
			...inMemoryConnections(),
			disconnectProvider: async () => {
				// The button is off during the wait, and a button that is off can lose the focus.
				await new Promise((done) => setTimeout(done, 100));
				return { error: new FailedAuthRequest() };
			},
		},
	},
	play: async ({ canvas }) => {
		const button = await canvas.findByRole("button", {
			name: /Disconnect Google/,
		});
		await userEvent.click(button);
		await canvas.findByRole("alert");

		await expect(button).toHaveFocus();
	},
};

/** The failed request did disconnect the account, and the focus is in the card. */
export const DisconnectedDespiteFailure: Story = {
	render: (args) => (
		<WithNewGateway {...args} create={failingAfterDisconnect} />
	),
	play: async ({ canvas }) => {
		await userEvent.click(
			await canvas.findByRole("button", { name: /Disconnect Google/ }),
		);
		await canvas.findByRole("button", { name: "Connect Google" });
		const section = canvas.getByRole("region", { name: "Sign-in methods" });

		await waitFor(() => expect(section).toHaveFocus());
	},
};

/** A user who moves on during "Disconnect" keeps the focus. */
export const LeavesFocus: Story = {
	render: (args) => (
		<WithNewGateway
			{...args}
			create={() => {
				const working = inMemoryConnections();
				return {
					...working,
					disconnectProvider: async (id) => {
						await userEvent.tab();
						return working.disconnectProvider(id);
					},
				};
			}}
		/>
	),
	play: async ({ canvas }) => {
		await userEvent.click(
			await canvas.findByRole("button", { name: /Disconnect Google/ }),
		);
		await canvas.findByRole("button", { name: "Connect Google" });

		await expect(
			canvas.getByRole("button", { name: "Connect GitHub" }),
		).toHaveFocus();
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

/** A failed "Connect" shows its reason. */
export const ConnectFails: Story = {
	args: {
		gateway: {
			...inMemoryConnections(),
			connectProvider: async () => ({ error: new FailedAuthRequest() }),
		},
	},
	play: async ({ canvas }) => {
		const expectedResult = "The sign-in service did not answer. Try again.";

		await userEvent.click(
			await canvas.findByRole("button", { name: "Connect GitHub" }),
		);
		const result = await canvas.findByRole("alert");

		await expect(result).toHaveTextContent(expectedResult);
	},
};
