import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";

import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
	type tabsListVariants,
} from "./tabs";

type TabsStoryArgs = {
	listVariant: NonNullable<Parameters<typeof tabsListVariants>[0]>["variant"];
	orientation: "horizontal" | "vertical";
	defaultValue: "account" | "password" | "settings";
	disableSettings: boolean;
};

/**
 * `Tabs` are a navigation component that organize related content into multiple panels, allowing users to switch between views within the same context.
 * Use `Tabs` when you need to group related content or settings into separate sections without navigating away from the page, such as profile sections, settings categories, or dashboards.
 * `Tabs` are interactive, as users actively select tabs to change the visible content.
 */
const meta: Meta<TabsStoryArgs> = {
	title: "Components/Tabs",
	component: Tabs,
	tags: ["autodocs"],
	args: {
		listVariant: "default",
		orientation: "horizontal",
		defaultValue: "account",
		disableSettings: false,
	},
	argTypes: {
		listVariant: { control: "inline-radio", options: ["default", "line"] },
		orientation: {
			control: "inline-radio",
			options: ["horizontal", "vertical"],
		},
		defaultValue: {
			control: "inline-radio",
			options: ["account", "password", "settings"],
		},
		disableSettings: { control: "boolean" },
	},
};

export default meta;
type Story = StoryObj<TabsStoryArgs>;

function TabsStory({
	listVariant,
	orientation,
	defaultValue,
	disableSettings,
}: TabsStoryArgs) {
	return (
		<div className="max-w-xl">
			<Tabs defaultValue={defaultValue} orientation={orientation}>
				<TabsList variant={listVariant}>
					<TabsTrigger value="account">Account</TabsTrigger>
					<TabsTrigger value="password">Password</TabsTrigger>
					<TabsTrigger value="settings" disabled={disableSettings}>
						Settings
					</TabsTrigger>
				</TabsList>

				<TabsContent value="account">
					<div className="py-2">
						<div className="text-sm font-medium">Account</div>
						<p className="mt-1 text-sm text-muted-foreground">
							Manage your account details.
						</p>
					</div>
				</TabsContent>

				<TabsContent value="password">
					<div className="py-2">
						<div className="text-sm font-medium">Password</div>
						<p className="mt-1 text-sm text-muted-foreground">
							Update your password settings.
						</p>
					</div>
				</TabsContent>

				<TabsContent value="settings">
					<div className="py-2">
						<div className="text-sm font-medium">Settings</div>
						<p className="mt-1 text-sm text-muted-foreground">
							Configure preferences for your workspace.
						</p>
					</div>
				</TabsContent>
			</Tabs>
		</div>
	);
}

/**
 * Interactive playground for the Tabs component.
 * Use the controls to explore list variants, orientation, and default selection.
 */

// ==========================================
// PLAYGROUND
// ==========================================

export const Playground: Story = {
	render: (args) => <TabsStory {...args} />,
};

// ==========================================
// VARIANT STORIES
// ==========================================

/**
 * The strip of the house: plain text over a `border` hairline. The active tab
 * is `foreground` ink in semibold with a 2 px `primary` underline.
 */
export const Default: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: (args) => <TabsStory {...args} />,
	args: {
		listVariant: "default",
	},
};

/**
 * The strip with no hairline, for a strip that sits on a rule already. The
 * active tab keeps its underline.
 */
export const Line: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: (args) => <TabsStory {...args} />,
	args: {
		listVariant: "line",
	},
};

// ==========================================
// ORIENTATION STORIES
// ==========================================

/**
 * Vertical tabs, for a list of sections at the side. The hairline runs beside
 * the tabs, and the active tab takes its mark on it.
 */
export const Vertical: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: (args) => <TabsStory {...args} />,
	args: {
		orientation: "vertical",
	},
};

// ==========================================
// STATE STORIES
// ==========================================

/**
 * Demonstrates a disabled tab trigger.
 */
export const DisabledSettingsTab: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: (args) => <TabsStory {...args} />,
	args: {
		disableSettings: true,
	},
};

// ==========================================
// INTERACTION TESTS
// ==========================================

/**
 * Play test: clicking a tab switches the visible panel.
 */
export const SwitchesPanelOnClick: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: (args) => <TabsStory {...args} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = "Update your password settings.";

		await userEvent.click(canvas.getByRole("tab", { name: "Password" }));
		const result = (await canvas.findByRole("tabpanel")).textContent;

		await expect(result).toContain(expectedResult);
	},
};

// ==========================================
// ADDITIONAL EXAMPLES
// ==========================================

/**
 * Play test: the tab the reader picks shows its underline.
 */
export const UnderlinesPickedTab: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: (args) => <TabsStory {...args} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const password = canvas.getByRole("tab", { name: "Password" });

		const expectedResult = "1";

		await userEvent.click(password);
		const result = getComputedStyle(password, "::after").opacity;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: once the reader picks another tab, the first tab loses its
 * underline.
 */
export const MovesUnderlineToPickedTab: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: (args) => <TabsStory {...args} />,
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const account = canvas.getByRole("tab", { name: "Account" });

		const expectedResult = "0";

		await userEvent.click(canvas.getByRole("tab", { name: "Password" }));
		const result = getComputedStyle(account, "::after").opacity;

		await expect(result).toBe(expectedResult);
	},
};

/**
 * Play test: the underline of the active tab is `primary`. The hidden probe
 * carries `bg-primary`, so the test reads the token's color in the active
 * theme.
 */
export const UnderlinesInPrimary: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: (args) => (
		<>
			<TabsStory {...args} />
			<span data-testid="primary-probe" className="hidden bg-primary" />
		</>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);
		const account = canvas.getByRole("tab", { name: "Account" });

		const expectedResult = getComputedStyle(
			canvas.getByTestId("primary-probe"),
		).backgroundColor;

		const result = getComputedStyle(account, "::after").backgroundColor;

		await expect(result).toBe(expectedResult);
	},
};
