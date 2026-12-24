import type { Meta, StoryObj } from "@storybook/react-vite";
import {
	Card,
	CardHeader,
	CardTitle,
	CardDescription,
	CardContent,
	CardFooter,
	CardAction,
	CARD_SIZES,
} from "./card";
import { Button } from "../button";

/**
 * A `Card` is a section of a page, set as in a printed paper. A 2 px rule in
 * `foreground` ink opens it, and the serif title sits under the rule. It has
 * no fill, no side borders, and no shadow, so rules and whitespace separate
 * the sections, not boxes. Use it to group related content, such as one
 * chart or one table with its title and source note.
 */
const meta: Meta<typeof Card> = {
	title: "Components/Card",
	component: Card,
	tags: ["autodocs"],
	argTypes: {
		size: {
			control: "select",
			options: CARD_SIZES,
			description: "Size variant of the card",
		},
	},
	args: {
		size: "default",
	},
};

export default meta;
type Story = StoryObj<typeof Card>;

/** Interactive playground for the Card component. */
export const Playground: Story = {
	render: (args) => (
		<Card {...args} className="max-w-md">
			<CardHeader>
				<CardTitle>Card Title</CardTitle>
				<CardDescription>
					This is a card description that provides context.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<p>Card content goes here. This is the main body of the card.</p>
			</CardContent>
			<CardFooter>
				<Button size="sm">Action</Button>
			</CardFooter>
		</Card>
	),
};

// ==========================================
// SIZE STORIES
// ==========================================

/** The default size: a 15.75 px gap under the rule and 13.5 px between parts. */
export const Default: Story = {
	args: {
		size: "default",
	},
	argTypes: {
		size: { control: { disable: true } },
	},
	render: (args) => (
		<Card {...args} className="max-w-md">
			<CardHeader>
				<CardTitle>Default Card</CardTitle>
				<CardDescription>A card with default size and spacing.</CardDescription>
			</CardHeader>
			<CardContent>
				<p>
					This section uses the default size. Its content aligns with the rule,
					with no inner padding at the sides.
				</p>
			</CardContent>
			<CardFooter>
				<Button size="sm">Primary Action</Button>
				<Button size="sm" variant="outline" className="ml-auto">
					Secondary
				</Button>
			</CardFooter>
		</Card>
	),
};

/** The small size: tighter gaps under the rule and between parts. */
export const Small: Story = {
	args: {
		size: "sm",
	},
	argTypes: {
		size: { control: { disable: true } },
	},
	render: (args) => (
		<Card {...args} className="max-w-md">
			<CardHeader>
				<CardTitle>Small Card</CardTitle>
				<CardDescription>A compact card with reduced spacing.</CardDescription>
			</CardHeader>
			<CardContent>
				<p>
					This section uses the small size, for dense pages such as a side
					panel.
				</p>
			</CardContent>
			<CardFooter>
				<Button size="xs">Action</Button>
			</CardFooter>
		</Card>
	),
};

// ==========================================
// COMPOSITION STORIES
// ==========================================

/** A section with a control at the end of its title block. */
export const WithHeaderAction: Story = {
	render: () => (
		<Card className="max-w-md">
			<CardHeader>
				<CardTitle>Notifications</CardTitle>
				<CardDescription>You have 3 unread messages.</CardDescription>
				<CardAction>
					<Button size="xs" variant="ghost">
						Mark all read
					</Button>
				</CardAction>
			</CardHeader>
			<CardContent>
				<div className="space-y-2">
					<p className="text-sm">Message 1: New comment on your post</p>
					<p className="text-sm">Message 2: Someone liked your photo</p>
					<p className="text-sm">Message 3: You have a new follower</p>
				</div>
			</CardContent>
		</Card>
	),
};

/** A section with only a title and content. */
export const Simple: Story = {
	render: () => (
		<Card className="max-w-md">
			<CardHeader>
				<CardTitle>Simple Card</CardTitle>
			</CardHeader>
			<CardContent>
				<p>A minimal card with just a title and content section.</p>
			</CardContent>
		</Card>
	),
};

/** A section with several content blocks and a footer under a hairline. */
export const MultipleContentSections: Story = {
	render: () => (
		<Card className="max-w-md">
			<CardHeader>
				<CardTitle>Project Overview</CardTitle>
				<CardDescription>Summary of project metrics and status</CardDescription>
			</CardHeader>
			<CardContent>
				<div className="space-y-4">
					<div>
						<p className="text-sm font-medium">Status</p>
						<p className="text-sm text-muted-foreground">In Progress</p>
					</div>
					<div>
						<p className="text-sm font-medium">Due Date</p>
						<p className="text-sm text-muted-foreground">January 15, 2026</p>
					</div>
					<div>
						<p className="text-sm font-medium">Team Members</p>
						<p className="text-sm text-muted-foreground">5 active members</p>
					</div>
				</div>
			</CardContent>
			<CardFooter>
				<Button size="sm" variant="outline">
					View Details
				</Button>
			</CardFooter>
		</Card>
	),
};

/** Both sizes side by side, 45 px apart, as sections sit on a page. */
export const SizeComparison: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: () => (
		<div className="grid grid-cols-1 md:grid-cols-2 gap-10">
			<div className="space-y-2">
				<Card size="default" className="max-w-md">
					<CardHeader>
						<CardTitle>Default Size</CardTitle>
						<CardDescription>Standard gaps under the rule</CardDescription>
					</CardHeader>
					<CardContent>
						<p>This section uses the default size.</p>
					</CardContent>
					<CardFooter>
						<Button size="sm">Action</Button>
					</CardFooter>
				</Card>
				<p className="text-xs text-muted-foreground text-center">
					size="default"
				</p>
			</div>

			<div className="space-y-2">
				<Card size="sm" className="max-w-md">
					<CardHeader>
						<CardTitle>Small Size</CardTitle>
						<CardDescription>Tighter gaps under the rule</CardDescription>
					</CardHeader>
					<CardContent>
						<p>This section uses the small size.</p>
					</CardContent>
					<CardFooter>
						<Button size="xs">Action</Button>
					</CardFooter>
				</Card>
				<p className="text-xs text-muted-foreground text-center">size="sm"</p>
			</div>
		</div>
	),
};
