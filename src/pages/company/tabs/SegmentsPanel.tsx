import { ChevronLeft, ChevronRight } from "lucide-react";
import * as React from "react";

import {
	amountFormat,
	MISSING,
	MISSING_INK,
} from "@/components/screener/format";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
} from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
	TableSortHead,
} from "@/components/ui/table";
import { Text } from "@/components/ui/text";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useValueOriginSource } from "@/contexts/CompanySourceContext";
import { usePhone } from "@/hooks/usePhone";
import { companyPath, pageSymbol, pageTicker } from "@/lib/company/search";
import { CANONICAL_ORIGIN } from "@/lib/head/pageHead";
import { nextColumnSort } from "@/lib/sort/sortByNullable";
import { cn } from "@/lib/utils";
import {
	TALL_BUTTON,
	TALL_SELECT,
} from "../../../components/company/cardControls";
import {
	CardHeading,
	CardNote,
	ChartCard,
} from "../../../components/company/ChartCard";
import { ChartImage } from "../../../components/company/ChartImage";
import { FlowChart, FlowTable } from "../../../components/company/FlowChart";
import {
	FIXED_COLUMN,
	ROW_LABEL_WIDTH,
	WRAPPED_ROW_LABEL,
} from "../../../components/company/format";
import {
	PeriodBarChart,
	type PeriodBarChartProps,
} from "../../../components/company/PeriodBarChart";
import { PeriodLineChart } from "../../../components/company/PeriodLineChart";
import { NO_VALUES } from "../../../components/company/periodChart";
import { SaveImageButton } from "../../../components/company/SaveImageButton";
import type {
	CompanyFile,
	SegmentAxis,
} from "../../../lib/company/companyFile";
import { NO_ORIGINS } from "../../../lib/company/parseCompanyFile";
import { DependentCompaniesCard } from "./DependentCompaniesCard";
import { ChartFactsCard } from "./FactsCard";
import type { TabPanelProps } from "./index";
import { revenueSourcesCard } from "./industryFlow";
import { LargeCustomersCard } from "./LargeCustomersCard";
import { operatingIncomeFlowCard } from "./operatingIncomeFlow";
import {
	AXIS_LABELS,
	ENTRY_NOUN,
	partsLink,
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
import { segmentFacts, segmentSources } from "./segmentFacts";
import { type SegmentFlowCard, segmentFlowCard } from "./segmentFlow";
import { sourceLines } from "./sourceLines";

/** The line that a company with no segments shows in place of the cards. */
export const NO_SEGMENTS =
	"The company file holds no segments or products for this company.";

/** The text of the button that leaves the parts of a segment. */
export const BACK_TO_SEGMENTS = "Business segments";

/**
 * The panel of Segments (DESIGN.md §8 "Segments"): cards 3.1 to 3.5 on the
 * segments of the company file, card 3.6 on its large customers, and card 3.7 on
 * the companies that name it as one. It shows the business segments first. When
 * the file also holds geographic segments or products, a switch above the cards
 * shows them. On a desktop the cards fill two columns, and below 1024 px they
 * stack in the order of their numbers. A company with no segments shows one line
 * that says so. A bank or an insurer shows card 3.5 under that line, because its
 * flow starts at the revenue sources. The view of the parts of one segment does
 * not show cards 3.6 and 3.7. A card that the tab does not show leaves no gap in
 * the numbers, so a card after it takes a lower number.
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
	const flowShows = React.useMemo(
		() => hasFlow(file, axis ?? null),
		[file, axis],
	);
	// The back button unmounts on the click, so the focus moves to the button of
	// the segment that the reader left.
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
			<div className="flex flex-col gap-6">
				<Text font="sans" size="lg" className="text-left text-muted-foreground">
					{NO_SEGMENTS}
				</Text>
				<SegmentFlow file={file} axis={null} parent={null} position={1} />
				<CustomerCards file={file} position={flowShows ? 2 : 1} />
			</div>
		);
	}
	const [revenue, operatingIncome] = cards.charts;
	const shown = {
		file,
		axis: parent === null ? axis : ("subsegment" as const),
		parent,
	};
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
				<SegmentChart card={revenue} {...shown} />
				<SegmentChart card={operatingIncome} {...shown} />
				<SegmentTable
					key={`${axis}:${parent ?? ""}`}
					card={cards.table}
					withParts={axis === "business" && parent === null ? withParts : null}
					onOpenParts={setOpened}
				/>
				<SegmentChart card={cards.margins} {...shown} />
				<SegmentFlow {...shown} position={5} />
				{parent === null && (
					<CustomerCards file={file} position={flowShows ? 6 : 5} />
				)}
			</div>
		</div>
	);
}

/** Cards 3.6 and 3.7. The first one that shows takes `position`. */
function CustomerCards({
	file,
	position,
}: {
	file: CompanyFile;
	position: number;
}) {
	return (
		<>
			<LargeCustomersCard file={file} position={position} />
			<DependentCompaniesCard
				file={file}
				position={position + (file.largeCustomers.length > 0 ? 1 : 0)}
			/>
		</>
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
				className={cn("btn-tactile", TALL_BUTTON)}
				onClick={onBack}
			>
				<ChevronLeft aria-hidden="true" />
				{BACK_TO_SEGMENTS}
			</Button>
			<h2
				ref={headingRef}
				tabIndex={-1}
				className="font-serif text-xl font-normal outline-none"
			>{`Business lines of ${name}`}</h2>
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

/** Card 3.1, 3.2, or 3.4. Its values open their filed facts, and "Save as image" saves the chart. */
function SegmentChart({
	card,
	file,
	axis,
	parent,
}: {
	card: SegmentChartCard;
	file: CompanyFile;
	axis: SegmentAxis;
	parent: string | null;
}) {
	const { periods, series } = card.data;
	const origins = useValueOriginSource();
	const drawn = { axis, parent, measure: card.measure };
	const parentName = parent === null ? null : segmentName(file, parent);
	const chart = (onBarClick?: PeriodBarChartProps["onBarClick"]) =>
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
				onBarClick={onBarClick}
			/>
		);
	const title = pictureTitle(card.title, axis, parentName);
	const image = async () => {
		// Without the facts, the image still names the SEC filings, but counts none.
		const { segments } = await origins.origins(file).catch(() => NO_ORIGINS);
		return (
			<ChartImage
				company={file.company.name}
				ticker={pageTicker(file.company)}
				title={title}
				caption={card.caption}
				chart={chart()}
				lines={sourceLines(
					segmentSources(file, segments, drawn),
					file.filings,
					segmentsAddress(file),
				)}
			/>
		);
	};
	return (
		<ChartFactsCard
			card={card}
			trailingActions={
				<SaveImageButton
					image={image}
					fileName={`${pageSymbol(file.company)}-${fileSlug(title)}.png`}
				/>
			}
			opensOnBarClick={card.form !== "lines"}
			file={file}
			factsOf={({ segments }, key, end) =>
				segmentFacts(file, segments, drawn, key, end)
			}
			chart={chart}
		/>
	);
}

/**
 * Returns the title of the saved picture. The picture has no switch and no
 * title of the parts view, so its title names the geographic view, or the
 * segment `parentName` whose parts it shows.
 */
function pictureTitle(
	title: string,
	axis: SegmentAxis,
	parentName: string | null,
): string {
	if (parentName !== null) return `${title} of ${parentName}`;
	return axis === "geographic"
		? title.replace("Segment", "Geographic Segment")
		: title;
}

/** Writes `title` as a part of a file name, such as `revenue-by-segment`. */
function fileSlug(title: string): string {
	return title
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

/** Returns the address of the Segments tab as a saved chart writes it, such as `arkadic.com/companies/AAPL/segments`. */
function segmentsAddress({ company }: CompanyFile): string {
	const { host } = new URL(CANONICAL_ORIGIN);
	return `${host}${companyPath(company)}/segments`;
}

/** What card 3.5 can show: the flow from the revenue sources, from the revenue of the parts, or from their operating income. */
type FlowMeasure = "sources" | "revenue" | "operatingIncome";

/**
 * Card 3.5: the flow of the parts through the revenue to the net income
 * in one fiscal year. When two parts hold an operating income, a switch above
 * the chart shows the flow of the operating income in its place. For a bank or
 * an insurer, the switch also shows the flow from the revenue sources. The card
 * opens with that flow when the latest fiscal year has no flow from two parts,
 * or when `axis` is `null` because the file holds no segments. The picker
 * lists the years newest first. The chosen year and the chosen flow stay when
 * the axis changes, while the axis holds them. A year with no flow shows the
 * reason and keeps the picker, and has no "Data" button.
 */
function SegmentFlow({
	file,
	axis,
	parent,
	position,
}: {
	file: CompanyFile;
	axis: SegmentAxis | null;
	parent: string | null;
	/** The card's place among the cards that the tab shows, from 1. */
	position: number;
}) {
	const phone = usePhone();
	const [chosen, setChosen] = React.useState<string | null>(null);
	const [picked, setPicked] = React.useState<FlowMeasure | null>(null);
	const flows = React.useMemo(
		() => flowsOf(file, axis, parent, chosen, phone),
		[file, axis, parent, chosen, phone],
	);
	const opening = React.useMemo(
		() => openingMeasure(file, axis, parent),
		[file, axis, parent],
	);
	const shown =
		flows.find(({ measure }) => measure === picked) ??
		flows.find(({ measure }) => measure === opening) ??
		flows[0];
	if (shown === undefined) return null;
	const { card } = shown;
	const { content, year } = card;
	const flow = content.kind === "flow" && {
		flow: content.flow,
		label: card.label,
		period: year.label,
		format: amountFormat(file.company.currency),
		whole: card.whole,
		wholeName: card.wholeName,
	};
	return (
		<ChartCard
			number={`3.${position}`}
			title={card.title}
			caption={card.caption}
			note={content.kind === "flow" ? content.note : undefined}
			className="min-w-0 lg:col-span-2"
			lead={
				flows.length > 1 && (
					<ToggleGroup
						aria-label="Flow of"
						variant="outline"
						size="sm"
						className="mb-4"
						value={[shown.measure]}
						onValueChange={(next) => {
							const one = flows.find(({ measure }) => measure === next[0]);
							if (one) setPicked(one.measure);
						}}
					>
						{flows.map(({ measure, label }) => (
							<ToggleGroupItem
								key={measure}
								value={measure}
								className="btn-tactile max-md:h-11"
							>
								{label}
							</ToggleGroupItem>
						))}
					</ToggleGroup>
				)
			}
			chart={
				flow ? (
					<FlowChart {...flow} />
				) : (
					<Text
						font="sans"
						size="sm"
						className="text-left text-muted-foreground"
					>
						{content.kind === "empty" && content.reason}
					</Text>
				)
			}
			table={flow ? <FlowTable {...flow} /> : null}
			actions={
				<Select
					value={year.end}
					onValueChange={(next) => setChosen(String(next))}
				>
					<SelectTrigger
						aria-label="Fiscal year of the flow"
						className={cn("btn-tactile font-monospace", TALL_SELECT)}
					>
						<SelectValue>{() => year.label}</SelectValue>
					</SelectTrigger>
					<SelectContent>
						{card.years.map(({ endsOn, label }) => (
							<SelectItem key={endsOn} value={endsOn}>
								{label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			}
		/>
	);
}

/** Returns the flows that card 3.5 can show, in the order of its switch. */
function flowsOf(
	file: CompanyFile,
	axis: SegmentAxis | null,
	parent: string | null,
	endsOn: string | null,
	compact: boolean,
): { measure: FlowMeasure; label: string; card: SegmentFlowCard }[] {
	const sources =
		parent === null ? revenueSourcesCard(file, endsOn, compact) : null;
	const revenue = axis && segmentFlowCard(file, axis, parent, endsOn, compact);
	const income = axis && operatingIncomeFlowCard(file, axis, parent, endsOn);
	return [
		...(revenue
			? [
					{
						measure: "revenue" as const,
						label: sources && axis ? `${ENTRY_NOUN[axis]}s` : "Revenue",
						card: revenue,
					},
				]
			: []),
		...(sources
			? [
					{
						measure: "sources" as const,
						label: "Sources",
						card: sources,
					},
				]
			: []),
		...(income
			? [
					{
						measure: "operatingIncome" as const,
						label: "Operating income",
						card: income,
					},
				]
			: []),
	];
}

/** Whether card 3.5 shows for all parts of `axis`. The year and the width change the flow, but not whether it exists. */
function hasFlow(file: CompanyFile, axis: SegmentAxis | null): boolean {
	return flowsOf(file, axis, null, null, false).length > 0;
}

/** Returns the flow that card 3.5 opens with: that of the parts when the latest fiscal year draws one, or else the revenue sources. */
function openingMeasure(
	file: CompanyFile,
	axis: SegmentAxis | null,
	parent: string | null,
): FlowMeasure {
	const latest = axis && segmentFlowCard(file, axis, parent, null);
	if (latest?.content.kind !== "flow") return "sources";
	const sources = parent === null ? revenueSourcesCard(file, null) : null;
	return sources !== null && sources.year.end > latest.year.end
		? "sources"
		: "revenue";
}

/**
 * Card 3.3: a table of the latest fiscal year, one row per segment, product,
 * or part, and the muted note of the card under it. A row of a segment in
 * `withParts` carries a button that names the count of its parts and calls `onOpenParts` with its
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
	withParts: ReadonlyMap<string, number> | null;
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
								{card.columns.map((field) => (
									<TableSortHead
										key={field}
										label={COLUMN_LABELS[field]}
										direction={sort?.field === field ? sort.direction : null}
										onSort={() => setSort(nextColumnSort(sort, field))}
									/>
								))}
							</TableRow>
						</TableHeader>
						<TableBody>
							{sortSegmentRows(card.rows, sort).map((row) => {
								const parts = withParts?.get(row.key);
								return (
									<TableRow key={row.key}>
										<TableHead
											scope="row"
											className={`${FIXED_COLUMN} font-normal`}
										>
											<span
												className={cn(
													ROW_LABEL_WIDTH,
													"flex flex-wrap items-center gap-x-2",
												)}
											>
												<span className={WRAPPED_ROW_LABEL}>{row.name}</span>
												{parts !== undefined ? (
													<Button
														variant="link"
														size="sm"
														className="btn-tactile h-auto px-0 py-2 pointer-coarse:min-h-11 pointer-coarse:px-2"
														data-parts-member={row.key}
														aria-label={`${partsLink(parts)} of ${row.name}`}
														onClick={() => onOpenParts(row.key)}
													>
														{partsLink(parts)}
														<ChevronRight aria-hidden="true" />
													</Button>
												) : null}
											</span>
										</TableHead>
										{card.columns.map((field) => (
											<Figure
												key={field}
												text={row[field]}
												sorted={sort?.field === field}
											/>
										))}
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
				)}
			</CardContent>
			<CardNote note={card.note} />
		</Card>
	);
}

/** The header of each figure column of card 3.3. */
const COLUMN_LABELS: Readonly<Record<SegmentSortField, string>> = {
	revenue: "Revenue",
	operatingIncome: "Operating income",
	margin: "Operating margin",
};

/**
 * A figure cell: mono and right-aligned, or a dimmed `—` when the figure is
 * missing. A cell of the sorted column takes a 40% `accent` tint.
 */
function Figure({ text, sorted }: { text: string | null; sorted: boolean }) {
	return (
		<TableCell
			className={cn("text-right font-monospace", sorted && "bg-accent/40")}
		>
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
