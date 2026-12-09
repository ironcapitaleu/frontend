import * as React from "react";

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
import { CardHeading, ChartCard } from "../../../components/company/ChartCard";
import { FIXED_COLUMN } from "../../../components/company/format";
import { PeriodBarChart } from "../../../components/company/PeriodBarChart";
import { PeriodLineChart } from "../../../components/company/PeriodLineChart";
import { NO_VALUES } from "../../../components/company/periodChart";
import { MISSING, MISSING_INK } from "../../../components/screener/format";
import type { SegmentAxis } from "../../../lib/company/companyFile";
import type { TabPanelProps } from "./index";
import {
	type SegmentChartCard,
	type SegmentTableCard,
	segmentAxes,
	segmentCards,
} from "./segmentCards";

/** The line that a company with no segments shows in place of the cards. */
export const NO_SEGMENTS =
	"The company file holds no segments or products for this company.";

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
	const [chosen, setChosen] = React.useState<SegmentAxis | null>(null);
	const axis = chosen !== null && axes.includes(chosen) ? chosen : axes[0];
	const cards = React.useMemo(
		() => (axis === undefined ? null : segmentCards(file, axis)),
		[file, axis],
	);
	if (axis === undefined || cards === null) {
		return (
			<Text font="sans" size="lg" className="text-left text-muted-foreground">
				{NO_SEGMENTS}
			</Text>
		);
	}
	const [revenue, operatingIncome] = cards.charts;
	return (
		<div className="flex flex-col gap-6">
			{axes.length > 1 && (
				<AxisSwitch axes={axes} value={axis} onChange={setChosen} />
			)}
			<div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
				<SegmentChart card={revenue} />
				<SegmentChart card={operatingIncome} />
				<SegmentTable card={cards.table} />
				<SegmentChart card={cards.margins} />
			</div>
		</div>
	);
}

/** The switch between the business segments, the geographic segments, and the products. One axis is always pressed. */
function AxisSwitch({
	axes,
	value,
	onChange,
}: {
	axes: readonly SegmentAxis[];
	value: SegmentAxis;
	onChange: (axis: SegmentAxis) => void;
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
 * Card 3.3: a table of the latest fiscal year, one row per segment or
 * product, and the muted note of the card under it. A card that is a table
 * has no "Data" button (DESIGN.md §8).
 */
function SegmentTable({ card }: { card: SegmentTableCard }) {
	const titleId = React.useId();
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
								<TableHead scope="col" className="text-right">
									Revenue
								</TableHead>
								<TableHead scope="col" className="text-right">
									Operating income
								</TableHead>
								<TableHead scope="col" className="text-right">
									Operating margin
								</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{card.rows.map((row) => (
								<TableRow key={row.key}>
									<TableHead
										scope="row"
										className={`${FIXED_COLUMN} font-normal`}
									>
										{row.name}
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
			{card.note ? (
				<p data-slot="chart-note" className="text-xs text-muted-foreground">
					{card.note}
				</p>
			) : null}
		</Card>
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
