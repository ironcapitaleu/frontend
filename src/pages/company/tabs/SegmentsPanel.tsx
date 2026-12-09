import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
} from "@/components/ui/card";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Text } from "@/components/ui/text";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
	CardHeading,
	CardNote,
	ChartCard,
} from "../../../components/company/ChartCard";
import { FIXED_COLUMN } from "../../../components/company/format";
import { PeriodBarChart } from "../../../components/company/PeriodBarChart";
import { PeriodLineChart } from "../../../components/company/PeriodLineChart";
import { NO_VALUES } from "../../../components/company/periodChart";
import { MISSING, MISSING_INK } from "../../../components/screener/format";
import type {
	CompanyFile,
	SegmentAxis,
} from "../../../lib/company/companyFile";
import type { TabPanelProps } from "./index";
import {
	nextSegmentSort,
	type SegmentChartCard,
	type SegmentSort,
	type SegmentSortField,
	type SegmentTableCard,
	sortSegmentRows,
	segmentAxes,
	segmentCards,
	type SwitchAxis,
	segmentsWithParts,
} from "./segmentCards";

/** The line that a company with no segments shows in place of the cards. */
export const NO_SEGMENTS =
	"The company file holds no segments or products for this company.";

/** The text of the button that opens the parts of a business segment. */
const PARTS_LINK = "Parts";

/** The text of the button that leaves the parts of a segment. */
export const BACK_TO_SEGMENTS = "Business segments";

const AXIS_LABELS: Record<SegmentAxis, string> = {
	business: "Business",
	geographic: "Geographic",
	product: "Product",
	subsegment: "Subsegment",
};

/**
 * The panel of Segments (DESIGN.md §8 "Segments"): cards 3.1 to 3.4 on the
 * segments of the company file, by fiscal year. It shows the business
 * segments first. When the file also holds geographic segments or products, a
 * switch above the cards shows them. On a desktop the cards fill two columns, and
 * below 1024 px they stack in the order of their numbers. A company with no
 * segments shows one line that says so.
 */
export function SegmentsPanel({ file }: TabPanelProps) {
	const axes = React.useMemo(() => segmentAxes(file.segments), [file]);
	const withParts = React.useMemo(
		() => segmentsWithParts(file.segments),
		[file],
	);
	const [chosen, setChosen] = React.useState<SwitchAxis | null>(null);
	const [opened, setOpened] = React.useState<string | null>(null);
	const panelRef = React.useRef<HTMLDivElement>(null);
	const leftParts = React.useRef<string | null>(null);
	const axis = chosen !== null && axes.includes(chosen) ? chosen : axes[0];
	const parent =
		axis === "business" && opened !== null && withParts.has(opened)
			? opened
			: null;
	const cards = React.useMemo(() => {
		if (axis === undefined) return null;
		return parent === null
			? segmentCards(file, axis)
			: segmentCards(file, "subsegment", parent);
	}, [file, axis, parent]);
	// The back button unmounts on the click, so the focus moves to the "Parts"
	// button of the segment that the reader left.
	React.useEffect(() => {
		if (parent !== null || leftParts.current === null) return;
		panelRef.current
			?.querySelector<HTMLElement>(
				`[data-parts-member="${CSS.escape(leftParts.current)}"]`,
			)
			?.focus();
		leftParts.current = null;
	}, [parent]);
	if (axis === undefined || cards === null) {
		return (
			<Text font="sans" size="lg" className="text-left text-muted-foreground">
				{NO_SEGMENTS}
			</Text>
		);
	}
	const [revenue, operatingIncome] = cards.charts;
	return (
		<div ref={panelRef} className="flex flex-col gap-6">
			{parent !== null ? (
				<PartsHeader
					name={segmentName(file, parent)}
					onBack={() => {
						leftParts.current = parent;
						setOpened(null);
					}}
				/>
			) : (
				axes.length > 1 && (
					<AxisSwitch axes={axes} value={axis} onChange={setChosen} />
				)
			)}
			<div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
				<SegmentChart card={revenue} />
				<SegmentChart card={operatingIncome} />
				<SegmentTable
					key={`${axis}:${parent ?? ""}`}
					card={cards.table}
					withParts={axis === "business" && parent === null ? withParts : null}
					onOpenParts={setOpened}
				/>
				<SegmentChart card={cards.margins} />
			</div>
		</div>
	);
}

/**
 * The head of the view of the parts of one business segment: a button back to
 * the business segments, and the name of the segment. The heading takes the
 * focus when the view opens, because the button that opened it is gone.
 */
function PartsHeader({ name, onBack }: { name: string; onBack: () => void }) {
	const headingRef = React.useRef<HTMLHeadingElement>(null);
	React.useEffect(() => headingRef.current?.focus(), []);
	return (
		<div className="flex flex-wrap items-center gap-3">
			<Button
				variant="outline"
				size="sm"
				className="btn-tactile"
				onClick={onBack}
			>
				<ChevronLeft aria-hidden="true" />
				{BACK_TO_SEGMENTS}
			</Button>
			<h2
				ref={headingRef}
				tabIndex={-1}
				className="font-serif text-xl font-normal outline-none"
			>{`Parts of ${name}`}</h2>
		</div>
	);
}

/** Returns the name of the business segment `member`, or the member when the file names no such segment. */
function segmentName(file: CompanyFile, member: string): string {
	return (
		file.segments.segments.find(
			(segment) => segment.axis === "business" && segment.member === member,
		)?.name ?? member
	);
}

/** The switch between the business segments, the geographic segments, and the products. One axis is always pressed. */
function AxisSwitch({
	axes,
	value,
	onChange,
}: {
	axes: readonly SwitchAxis[];
	value: SwitchAxis;
	onChange: (axis: SwitchAxis) => void;
}) {
	return (
		<ToggleGroup
			aria-label="Segments by"
			variant="outline"
			size="sm"
			value={[value]}
			onValueChange={(next) => {
				const picked = axes.find((axis) => axis === next[0]);
				if (picked) onChange(picked);
			}}
		>
			{axes.map((axis) => (
				<ToggleGroupItem key={axis} value={axis}>
					{AXIS_LABELS[axis]}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}

function SegmentChart({ card }: { card: SegmentChartCard }) {
	const { periods, series } = card.data;
	return (
		<ChartCard
			number={card.number}
			title={card.title}
			caption={card.caption}
			note={card.note}
			data={card.data}
			className="min-w-0"
			chart={
				card.form === "lines" ? (
					<PeriodLineChart
						periods={periods}
						series={series}
						label={card.label}
						formatTick={card.formatTick}
						bounds={card.bounds}
					/>
				) : (
					<PeriodBarChart
						periods={periods}
						series={series}
						label={card.label}
						layout={card.form}
						formatTick={card.formatTick}
					/>
				)
			}
		/>
	);
}

/**
 * Card 3.3: a table of the latest fiscal year, one row per segment, product,
 * or part, and the muted note of the card under it. A row of a segment in
 * `withParts` carries a "Parts" button that calls `onOpenParts` with its
 * member. Each figure header sorts its column: descending, ascending, then
 * off, and it carries `aria-sort`. A card that is a table has no "Data" button
 * (DESIGN.md §8).
 */
function SegmentTable({
	card,
	withParts,
	onOpenParts,
}: {
	card: SegmentTableCard;
	withParts: ReadonlySet<string> | null;
	onOpenParts: (member: string) => void;
}) {
	const titleId = React.useId();
	const [sort, setSort] = React.useState<SegmentSort | null>(null);
	return (
		<Card role="region" aria-labelledby={titleId} className="min-w-0">
			<CardHeader>
				<CardHeading id={titleId} number={card.number} title={card.title} />
				<CardDescription>{card.caption}</CardDescription>
			</CardHeader>
			<CardContent>
				{card.rows.length === 0 ? (
					<Text
						font="sans"
						size="sm"
						className="text-left text-muted-foreground"
					>
						{NO_VALUES}
					</Text>
				) : (
					<Table aria-labelledby={titleId}>
						<TableHeader>
							<TableRow>
								<TableHead scope="col" className={FIXED_COLUMN}>
									{card.rowHeading}
								</TableHead>
								{SORT_COLUMNS.map(({ field, label }) => (
									<SortableHead
										key={field}
										field={field}
										label={label}
										sort={sort}
										onSort={(next) => setSort(nextSegmentSort(sort, next))}
									/>
								))}
							</TableRow>
						</TableHeader>
						<TableBody>
							{sortSegmentRows(card.rows, sort).map((row) => (
								<TableRow key={row.key}>
									<TableHead
										scope="row"
										className={`${FIXED_COLUMN} font-normal`}
									>
										<span className="flex items-center gap-2">
											{row.name}
											{withParts?.has(row.key) ? (
												<Button
													variant="link"
													size="sm"
													className="btn-tactile h-auto p-0 pointer-coarse:min-h-11 pointer-coarse:px-2"
													data-parts-member={row.key}
													aria-label={`Parts of ${row.name}`}
													onClick={() => onOpenParts(row.key)}
												>
													{PARTS_LINK}
													<ChevronRight aria-hidden="true" />
												</Button>
											) : null}
										</span>
									</TableHead>
									<Figure text={row.revenue} />
									<Figure text={row.operatingIncome} />
									<Figure text={row.margin} />
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</CardContent>
			<CardNote note={card.note} />
		</Card>
	);
}

/** The figure columns of card 3.3, in their order. */
const SORT_COLUMNS: readonly {
	readonly field: SegmentSortField;
	readonly label: string;
}[] = [
	{ field: "revenue", label: "Revenue" },
	{ field: "operatingIncome", label: "Operating income" },
	{ field: "margin", label: "Operating margin" },
];

/** A figure header of card 3.3 that sorts its column on a press and reports `aria-sort`. */
function SortableHead({
	field,
	label,
	sort,
	onSort,
}: {
	field: SegmentSortField;
	label: string;
	sort: SegmentSort | null;
	onSort: (field: SegmentSortField) => void;
}) {
	const direction = sort?.field === field ? sort.direction : null;
	return (
		<TableHead
			scope="col"
			aria-sort={
				direction === "asc"
					? "ascending"
					: direction === "desc"
						? "descending"
						: undefined
			}
			className={direction ? "bg-accent/40 text-right" : "text-right"}
		>
			<button
				type="button"
				onClick={() => onSort(field)}
				className={`inline-flex cursor-pointer items-center gap-1 rounded-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 pointer-coarse:min-h-11 ${
					direction
						? "text-foreground"
						: "text-muted-foreground hover:text-foreground"
				}`}
			>
				{label}
				{direction === "asc" ? (
					<ArrowUp className="size-3" aria-hidden="true" />
				) : direction === "desc" ? (
					<ArrowDown className="size-3" aria-hidden="true" />
				) : null}
			</button>
		</TableHead>
	);
}

/** A figure cell: mono and right-aligned, or a dimmed `—` when the figure is missing. */
function Figure({ text }: { text: string | null }) {
	return (
		<TableCell className="text-right font-monospace">
			{text ?? (
				<>
					<span aria-hidden="true" className={MISSING_INK}>
						{MISSING}
					</span>
					<span className="sr-only">no value</span>
				</>
			)}
		</TableCell>
	);
}
