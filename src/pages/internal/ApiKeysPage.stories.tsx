import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { MemoryRouter, Route, Routes } from "react-router";

import { AccountLayout } from "../../components/account/AccountLayout";
import { ApiKeyGatewayProvider } from "../../contexts/ApiKeyGatewayContext";
import { AuthProvider } from "../../contexts/AuthContext";
import { API_KEYS_PATH } from "../../lib/account/paths";
import { inMemoryApiKeys } from "../../test/fixtures/apiKeys/in-memory";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import ApiKeysPage from "./ApiKeysPage";

const signedIn = alwaysAuthenticatedAuth();

function SignedInPage() {
	const [gateway] = useState(() => inMemoryApiKeys());
	return (
		<AuthProvider gateway={signedIn}>
			<ApiKeyGatewayProvider gateway={gateway}>
				<MemoryRouter initialEntries={[API_KEYS_PATH]}>
					<Routes>
						<Route element={<AccountLayout />}>
							<Route path={API_KEYS_PATH} element={<ApiKeysPage />} />
						</Route>
					</Routes>
				</MemoryRouter>
			</ApiKeyGatewayProvider>
		</AuthProvider>
	);
}

/** The API keys of a signed-in user, under the tabs of the account area. */
const meta: Meta<typeof ApiKeysPage> = {
	title: "Pages/ApiKeysPage",
	component: ApiKeysPage,
	tags: ["autodocs"],
	parameters: { layout: "fullscreen" },
	render: () => <SignedInPage />,
};

export default meta;
type Story = StoryObj<typeof ApiKeysPage>;

/** An account with one active and one revoked key. */
export const Default: Story = {};

/** The page at a phone width. */
export const Mobile: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
};
