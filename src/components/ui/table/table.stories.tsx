import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import {
	Table,
	TableBody,
	TableCaption,
	TableCell,
	TableFooter,
	TableHead,
	TableHeader,
	TableRow,
	TableSortHead,
} from "./table";

type TableStoryArgs = {
	showCaption: boolean;
	caption: string;
	showFooter: boolean;
	showNotes: boolean;
	constrainedWidth: boolean;
	rowCount: number;
	selectedRow: number;
};

/**
 * A `Table` sets structured data in rows and columns, as in a printed paper.
 * A 2 px ink rule opens the header, a 1 px ink rule closes it, and a 1 px ink
 * rule closes the table. Every second row takes the `stripe` fill, so the
 * eye holds its row across a wide table. A selected row takes the `accent`
 * fill and a 2 px `primary` mark at its start. Numbers are mono and
 * right-aligned.
 */
function InvoicesTableStory({
	showCaption,
	caption,
	showFooter,
	showNotes,
	constrainedWidth,
	rowCount,
	selectedRow,
}: TableStoryArgs) {
	const visibleInvoices = invoices.slice(0, rowCount);
	const colCount = showNotes ? 5 : 4;

	const table = (
		<Table>
			{showCaption ? <TableCaption>{caption}</TableCaption> : null}
			<TableHeader>
				<TableRow>
					<TableHead className="w-[100px]">Invoice</TableHead>
					<TableHead>Status</TableHead>
					<TableHead>Method</TableHead>
					{showNotes ? (
						<TableHead className="w-[240px]">Notes</TableHead>
					) : null}
					<TableHead className="text-right">Amount</TableHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				{visibleInvoices.length === 0 ? (
					<TableRow>
						<TableCell
							colSpan={colCount}
							className="text-center text-muted-foreground"
						>
							No invoices.
						</TableCell>
					</TableRow>
				) : (
					visibleInvoices.map((invoice, index) => (
						<TableRow
							key={invoice.invoice}
							data-state={index === selectedRow ? "selected" : undefined}
						>
							<TableCell className="font-medium">{invoice.invoice}</TableCell>
							<TableCell>{invoice.paymentStatus}</TableCell>
							<TableCell>{invoice.paymentMethod}</TableCell>
							{showNotes ? (
								<TableCell className="whitespace-nowrap">
									{invoice.note}
								</TableCell>
							) : null}
							<TableCell className="text-right font-monospace">
								{invoice.totalAmount}
							</TableCell>
						</TableRow>
					))
				)}
			</TableBody>
			{showFooter ? (
				<TableFooter>
					<TableRow>
						<TableCell colSpan={colCount - 1}>Total</TableCell>
						<TableCell className="text-right font-monospace">
							$2,500.00
						</TableCell>
					</TableRow>
				</TableFooter>
			) : null}
		</Table>
	);

	return constrainedWidth ? <div className="max-w-md">{table}</div> : table;
}

const meta: Meta<typeof InvoicesTableStory> = {
	title: "Components/Table",
	component: InvoicesTableStory,
	tags: ["autodocs"],
	parameters: {
		layout: "padded",
	},
	args: {
		showCaption: true,
		caption: "A list of your recent invoices.",
		showFooter: true,
		showNotes: false,
		constrainedWidth: false,
		rowCount: 7,
		selectedRow: -1,
	},
	argTypes: {
		showCaption: { control: "boolean" },
		caption: { control: "text" },
		showFooter: { control: "boolean" },
		showNotes: { control: "boolean" },
		constrainedWidth: { control: "boolean" },
		rowCount: { control: "number", min: 0, max: 7, step: 1 },
		selectedRow: {
			control: "number",
			min: -1,
			max: 6,
			step: 1,
			description: "Index of the selected row, or -1 for none",
		},
	},
};

export default meta;
type Story = StoryObj<typeof meta>;

type Invoice = {
	invoice: string;
	paymentStatus: "Paid" | "Pending" | "Unpaid";
	totalAmount: string;
	paymentMethod: string;
	note?: string;
};

const invoices: Invoice[] = [
	{
		invoice: "INV001",
		paymentStatus: "Paid",
		totalAmount: "$250.00",
		paymentMethod: "Credit Card",
		note: "Monthly subscription",
	},
	{
		invoice: "INV002",
		paymentStatus: "Pending",
		totalAmount: "$150.00",
		paymentMethod: "PayPal",
		note: "Awaiting confirmation",
	},
	{
		invoice: "INV003",
		paymentStatus: "Unpaid",
		totalAmount: "$350.00",
		paymentMethod: "Bank Transfer",
		note: "Net 30 terms",
	},
	{
		invoice: "INV004",
		paymentStatus: "Paid",
		totalAmount: "$450.00",
		paymentMethod: "Credit Card",
		note: "Annual renewal",
	},
	{
		invoice: "INV005",
		paymentStatus: "Paid",
		totalAmount: "$550.00",
		paymentMethod: "PayPal",
		note: "Includes add-ons",
	},
	{
		invoice: "INV006",
		paymentStatus: "Pending",
		totalAmount: "$200.00",
		paymentMethod: "Bank Transfer",
		note: "Bank processing in progress",
	},
	{
		invoice: "INV007",
		paymentStatus: "Unpaid",
		totalAmount: "$300.00",
		paymentMethod: "Credit Card",
		note: "Payment failed — retry required",
	},
];

// ==========================================
// PLAYGROUND
// ==========================================

/** Interactive playground for the Table component. */
export const Playground: Story = {
	render: (args) => <InvoicesTableStory {...args} />,
};

// ==========================================
// LAYOUT STORIES
// ==========================================

/**
 * Demonstrates horizontal scrolling behavior by constraining width.
 */
export const ConstrainedWidth: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: (args) => <InvoicesTableStory {...args} />,
	args: {
		constrainedWidth: true,
		showNotes: true,
	},
};

// ==========================================
// CONTENT STORIES
// ==========================================

/**
 * Minimal table: header + body only.
 */
export const Minimal: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: (args) => <InvoicesTableStory {...args} />,
	args: {
		showCaption: false,
		showFooter: false,
		showNotes: false,
		rowCount: 3,
	},
};

/**
 * Table with an additional notes column.
 */
export const WithNotesColumn: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: (args) => <InvoicesTableStory {...args} />,
	args: {
		showNotes: true,
		rowCount: 5,
	},
};

/**
 * Empty state example (no rows).
 */
export const Empty: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: (args) => <InvoicesTableStory {...args} />,
	args: {
		rowCount: 0,
		showFooter: false,
		showNotes: false,
	},
};

// ==========================================
// STATE STORIES
// ==========================================

/**
 * A selected row takes the `accent` fill and a 2 px `primary` mark at its
 * start. Set `data-state="selected"` on the row. The selected row here is the
 * fourth, a striped row, so the fill shows against the stripe.
 */
export const SelectedRow: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: (args) => <InvoicesTableStory {...args} />,
	args: {
		selectedRow: 3,
	},
};

const onSortAmount = fn();

/**
 * Play test: a `TableSortHead` sorts its column on a press. The header of the
 * sorted column takes a 40% `accent` tint, an arrow for its direction, and
 * `aria-sort`. Each header here shows one state: "Amount" is unsorted, "Fee"
 * sorts ascending, and "Tax" sorts descending. A press of "Amount" calls
 * `onSort` once.
 */
export const SortableHeaders: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: () => (
		<Table>
			<TableHeader>
				<TableRow>
					<TableHead scope="col">Invoice</TableHead>
					<TableSortHead
						label="Amount"
						direction={null}
						onSort={onSortAmount}
					/>
					<TableSortHead label="Fee" direction="asc" onSort={fn()} />
					<TableSortHead label="Tax" direction="desc" onSort={fn()} />
				</TableRow>
			</TableHeader>
			<TableBody>
				<TableRow>
					<TableCell>INV001</TableCell>
					<TableCell className="text-right font-monospace">$250.00</TableCell>
					<TableCell className="bg-accent/40 text-right font-monospace">
						$2.50
					</TableCell>
					<TableCell className="bg-accent/40 text-right font-monospace">
						$20.00
					</TableCell>
				</TableRow>
			</TableBody>
		</Table>
	),
	play: async ({ canvasElement }) => {
		const canvas = within(canvasElement);

		const expectedResult = 1;

		onSortAmount.mockClear();
		await userEvent.click(canvas.getByRole("button", { name: "Amount" }));
		const result = onSortAmount.mock.calls.length;

		await expect(result).toBe(expectedResult);
	},
};

/** A `TableSortHead` with a small chart below its button. The header keeps the name of its column only. */
export const SortHeadWithContent: Story = {
	parameters: {
		controls: { disable: true },
	},
	render: () => (
		<Table>
			<TableHeader>
				<TableRow>
					<TableSortHead label="Fee" direction={null} onSort={fn()}>
						<div
							role="img"
							aria-label="Fees by month"
							className="ml-auto h-6 w-24 bg-muted"
						/>
					</TableSortHead>
				</TableRow>
			</TableHeader>
			<TableBody>
				<TableRow>
					<TableCell className="text-right font-monospace">$2.50</TableCell>
				</TableRow>
			</TableBody>
		</Table>
	),
	play: async ({ canvasElement }) => {
		const header = within(canvasElement).getByRole("columnheader");

		const expectedResult = "Fee";

		await expect(header).toHaveAccessibleName(expectedResult);
	},
};
