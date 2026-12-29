import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes } from "react-router";

import { AccountLayout } from "../../components/account/AccountLayout";
import { ApiKeyGatewayProvider } from "../../contexts/ApiKeyGatewayContext";
import { AuthProvider } from "../../contexts/AuthContext";
import { UsageGatewayProvider } from "../../contexts/UsageGatewayContext";
import { USAGE_PATH } from "../../lib/account/paths";
import { inMemoryApiKeys } from "../../test/fixtures/apiKeys/in-memory";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { alwaysLoadedUsage } from "../../test/fixtures/usage/always-loaded";
import { fakeUsage } from "../../test/fixtures/usage/usage";
import UsagePage from "./UsagePage";

const signedIn = alwaysAuthenticatedAuth();
const apiKeys = inMemoryApiKeys();
/** The next reset is always 9 hours away, so the page shows the calls left. */
const usage = alwaysLoadedUsage({
	...fakeUsage,
	resetsAt: new Date(Date.now() + 9 * 60 * 60 * 1000),
});

function SignedInPage() {
	return (
		<AuthProvider gateway={signedIn}>
			<ApiKeyGatewayProvider gateway={apiKeys}>
				<UsageGatewayProvider gateway={usage}>
					<MemoryRouter initialEntries={[USAGE_PATH]}>
						<Routes>
							<Route element={<AccountLayout />}>
								<Route path={USAGE_PATH} element={<UsagePage />} />
							</Route>
						</Routes>
					</MemoryRouter>
				</UsageGatewayProvider>
			</ApiKeyGatewayProvider>
		</AuthProvider>
	);
}

/** The API calls of a signed-in user, under the tabs of the account area. */
const meta: Meta<typeof UsagePage> = {
	title: "Pages/UsagePage",
	component: UsagePage,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	render: () => <SignedInPage />,
};

export default meta;
type Story = StoryObj<typeof UsagePage>;

/** An account with calls on each of the last 30 days. */
export const Default: Story = {};

/** The page at a phone width. */
export const Mobile: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
};
