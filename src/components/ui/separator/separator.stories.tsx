import type { Meta, StoryObj } from "@storybook/react-vite";

import { SEPARATOR_VARIANTS, Separator } from "./separator";

/**
 * A `Separator` divides content with a line, the way rules divide a printed
 * page. Rules and whitespace separate content, boxes do not. Pick the weight
 * by what the line divides: a `hairline` for light things such as a toolbar
 * group, a `rule` to open a section, and a `double` rule between page regions.
 * It is not interactive.
 */
const meta: Meta<typeof Separator> = {
	title: "Components/Separator",
	component: Separator,
	tags: ["autodocs"],
	args: {
		orientation: "horizontal",
		variant: "hairline",
	},
	argTypes: {
		orientation: {
			control: "inline-radio",
			options: ["horizontal", "vertical"],
		},
		variant: {
			control: "inline-radio",
			options: SEPARATOR_VARIANTS,
			description: "Weight of the line",
		},
		className: { control: { disable: true } },
	},
};

export default meta;
type Story = StoryObj<typeof Separator>;

const renderSeparator: Story["render"] = (args) => {
	if (args.orientation === "vertical") {
		return (
			<div className="flex h-20 max-w-md items-stretch">
				<div className="flex flex-1 items-center justify-center text-sm font-medium">
					Section A
				</div>
				<Separator {...args} className="mx-4" />
				<div className="flex flex-1 items-center justify-center text-sm font-medium">
					Section B
				</div>
			</div>
		);
	}

	return (
		<div className="flex max-w-md flex-col gap-3">
			<div className="text-sm font-medium">Section A</div>
			<Separator {...args} />
			<div className="text-sm font-medium">Section B</div>
		</div>
	);
};

/** Interactive playground for the separator. */
export const Playground: Story = {
	render: renderSeparator,
};

/** The default weight: a hairline in `border`. */
export const Hairline: Story = {
	render: renderSeparator,
	args: { variant: "hairline" },
	argTypes: { variant: { control: { disable: true } } },
};

/** A 2 px rule in `foreground` ink. It opens a section. */
export const Rule: Story = {
	render: renderSeparator,
	args: { variant: "rule" },
	argTypes: { variant: { control: { disable: true } } },
};

/** A double rule in `foreground` ink. It divides page regions. */
export const Double: Story = {
	render: renderSeparator,
	args: { variant: "double" },
	argTypes: { variant: { control: { disable: true } } },
};

/** A vertical hairline between side-by-side content. */
export const Vertical: Story = {
	render: renderSeparator,
	args: { orientation: "vertical" },
	argTypes: { orientation: { control: { disable: true } } },
};

/** A vertical hairline divides button groups in a toolbar. */
export const InToolbar: Story = {
	parameters: { controls: { disable: true } },
	render: () => (
		<div className="inline-flex h-10 items-center gap-1">
			<button
				type="button"
				className="hover:bg-accent rounded-md px-2 py-1 text-sm transition-colors"
			>
				Cut
			</button>
			<button
				type="button"
				className="hover:bg-accent rounded-md px-2 py-1 text-sm transition-colors"
			>
				Copy
			</button>
			<Separator orientation="vertical" className="mx-2 h-5 self-center" />
			<button
				type="button"
				className="hover:bg-accent rounded-md px-2 py-1 text-sm transition-colors"
			>
				Paste
			</button>
		</div>
	),
};

/** Each weight in its place on a page: a double rule under the page header, a rule over each section. */
export const OnAPage: Story = {
	parameters: { controls: { disable: true } },
	render: () => (
		<div className="flex max-w-xl flex-col gap-6">
			<h1 className="font-serif text-3xl">Annual Report</h1>
			<Separator variant="double" />
			<div className="flex flex-col gap-3">
				<Separator variant="rule" />
				<h2 className="font-serif text-lg">1.1 About this Report</h2>
				<p className="text-muted-foreground text-sm">
					The first section opens with a 2 px rule in ink.
				</p>
			</div>
			<div className="flex flex-col gap-3">
				<Separator variant="rule" />
				<h2 className="font-serif text-lg">1.2 Getting Started</h2>
				<p className="text-muted-foreground text-sm">
					The second section opens the same way. No box surrounds either.
				</p>
			</div>
		</div>
	),
};
