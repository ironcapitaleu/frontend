import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router";

import { API_KEYS_PATH, PROFILE_PATH, USAGE_PATH } from "@/lib/account/paths";
import { AccountTabs } from "./AccountTabs";

/** The tab strip of the account area. The tab of the current address has the underline. */
const meta: Meta<typeof AccountTabs> = {
	title: "Account/AccountTabs",
	component: AccountTabs,
	tags: ["autodocs"],
	decorators: [
		(Story, { parameters }) => (
			<MemoryRouter initialEntries={[parameters.path as string]}>
				<div className="p-6">
					<Story />
				</div>
			</MemoryRouter>
		),
	],
	parameters: { path: PROFILE_PATH },
};

export default meta;
type Story = StoryObj<typeof AccountTabs>;

/** The profile is open. */
export const Profile: Story = {};

/** The API keys are open. */
export const ApiKeys: Story = { parameters: { path: API_KEYS_PATH } };

/** The usage is open. */
export const Usage: Story = { parameters: { path: USAGE_PATH } };

/** The strip at a phone width. */
export const Phone: Story = {
	globals: { viewport: { value: "mobile1", isRotated: false } },
};
