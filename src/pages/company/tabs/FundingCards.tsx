import * as React from "react";

import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ChartCard } from "../../../components/company/ChartCard";
import { PartsDonut } from "../../../components/company/PartsDonut";
import {
	PeriodBarChart,
	type PeriodBarChartProps,
} from "../../../components/company/PeriodBarChart";
import {
	FilterChip,
	useFocusAfterRemove,
} from "../../../components/ui/filter-chip";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { yearCaption } from "./capitalStructureCards";
import {
	closeSide,
	FUNDING_LEVELS,
	LEVEL_NAMES,
	levelColors,
	type FundingLevel,
	type FundingSide,
	type FundingView,
	fundingRing,
	fundingView,
	openSide,
	ringName,
	shadeColor,
	sidesWithoutTotal,
} from "./fundingView";
import { hasValues } from "./chartSeries";
import { SaveChartButton } from "./SaveChartButton";
import type { DrawnSource } from "./sourceLines";

/** What the parts of a side rest on. We calculate some of them, such as "Other current liabilities". */
const PART_SOURCES: readonly DrawnSource[] = [
	{ filings: null, isCalculated: true },
	{ filings: null, isCalculated: false },
];

/**
 * Card 5.2: liabilities and equity at each fiscal year end, as bars. The
 * switch or a click on a bar of liabilities or equity opens its parts.
 * Liabilities stack, and the total and the equity draw side by side. A band
 * marks each period in `pinned`.
 */
export function FundingBarsCard({
	file,
	pinned,
}: {
	file: CompanyFile;
	/** The end dates of the periods that draw a band, such as the chosen fiscal year. */
	pinned: readonly string[];
}) {
	const [level, setLevel] = React.useState<FundingLevel>("total");
	const view = React.useMemo(() => fundingView(file, level), [file, level]);
	const bars = (
		controls?: Pick<PeriodBarChartProps, "pinned" | "onBarClick">,
	) => (
		<PeriodBarChart
			periods={view.periods}
			series={view.series}
			layout={view.stacks ? "stacked" : "grouped"}
			colors={levelColors(level)}
			label={levelName(level)}
			{...controls}
		/>
	);
	return (
		<ChartCard
			number="5.2"
			title="Liabilities and Equity"
			caption={view.caption}
			data={view}
			className="min-w-0"
			chart={
				<div className="grid gap-3">
					<LevelSwitch value={level} onChange={setLevel} />
					{bars({
						pinned,
						onBarClick: view.series.some(({ opens }) => opens !== null)
							? ({ series }) => {
									const opens = view.series[series]?.opens;
									if (opens) setLevel(opens);
								}
							: undefined,
					})}
				</div>
			}
			actions={
				hasValues(view) && (
					<SaveChartButton
						file={file}
						tab="capitalStructure"
						title={levelName(level)}
						caption={view.caption}
						chart={bars()}
						sources={level === "total" ? [] : PART_SOURCES}
					/>
				)
			}
		/>
	);
}

/**
 * Card 5.3: the parts of liabilities and equity at one fiscal year end, as a
 * ring, at the fiscal year at `year`. A slice or a legend entry of a side
 * opens its parts, and both sides can be open at once, so the parts of the
 * liabilities stand next to the equity. Each open side shows a chip above
 * the ring whose × closes it. A side with parts but no
 * total, or a total of zero, has no slice and no legend entry, so a button
 * under the ring opens it.
 */
export function FundingDonutCard({
	file,
	year,
}: {
	file: CompanyFile;
	/** The index into the annual periods of the fiscal year that the ring shows. */
	year: number;
}) {
	const [opened, setOpened] = React.useState<readonly FundingSide[]>([]);
	const { scopeRef, removing } = useFocusAfterRemove<HTMLDivElement>();
	const view = React.useMemo(() => fundingRing(file, opened), [file, opened]);
	const period = view.periods[year];
	const caption = yearCaption(file, year) ?? view.caption;
	const parts = view.series.map((part) => ({
		key: part.key,
		name: part.name,
		value: part.points[year]?.value ?? null,
		color: shadeColor(part),
		opens: part.opens !== null,
	}));
	const donut = (onPartClick?: (index: number) => void) =>
		period && (
			<PartsDonut
				label={`${ringName(opened)} at the end of ${period.label}`}
				total={formatTotal(view, year)}
				whole={view.totals[year] ?? null}
				format={view.series[0]?.format ?? String}
				parts={parts}
				onPartClick={onPartClick}
			/>
		);
	return (
		<ChartCard
			number="5.3"
			title="Liabilities and Equity in One Year"
			caption={caption}
			data={view}
			className="min-w-0"
			chart={
				<div ref={scopeRef} className="grid gap-4">
					{opened.length > 0 && (
						<ul aria-label="Open sides" className="flex flex-wrap gap-2 py-2">
							{opened.map((side, index) => (
								<li key={side}>
									<FilterChip
										label={LEVEL_NAMES[side]}
										removeLabel={`Close ${LEVEL_NAMES[side]}`}
										onRemove={() => {
											removing(index);
											setOpened((sides) => closeSide(sides, side));
										}}
									/>
								</li>
							))}
						</ul>
					)}
					{donut((index) => {
						const side = view.series[index]?.side;
						if (side) setOpened((sides) => openSide(sides, side));
					})}
					{sidesWithoutTotal(file, opened, year).map((side) => (
						<Button
							key={side}
							variant="outline"
							size="sm"
							className="btn-tactile justify-self-start pointer-coarse:min-h-11"
							onClick={() => setOpened((sides) => openSide(sides, side))}
						>
							{`Show the parts of ${LEVEL_NAMES[side].toLowerCase()}`}
						</Button>
					))}
				</div>
			}
			actions={
				// A ring draws no slice for a part of zero or less.
				parts.some(({ value }) => value !== null && value > 0) && (
					<SaveChartButton
						file={file}
						tab="capitalStructure"
						title={
							opened.length === 0
								? "Liabilities and Equity in One Year"
								: ringName(opened)
						}
						caption={caption}
						chart={donut()}
						sources={opened.length === 0 ? [] : PART_SOURCES}
					/>
				)
			}
		/>
	);
}

/** The switch of the level of card 5.2. One level is always pressed. */
function LevelSwitch({
	value,
	onChange,
}: {
	value: FundingLevel;
	onChange: (level: FundingLevel) => void;
}) {
	return (
		<ToggleGroup
			aria-label="Level"
			variant="outline"
			size="sm"
			value={[value]}
			onValueChange={(next) => {
				const picked = FUNDING_LEVELS.find(({ level }) => level === next[0]);
				if (picked) onChange(picked.level);
			}}
		>
			{FUNDING_LEVELS.map(({ level, name }) => (
				<ToggleGroupItem key={level} value={level} className="btn-tactile">
					{name}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}

/** Names a level for a screen reader, such as `Parts of liabilities`. */
function levelName(level: FundingLevel): string {
	if (level === "total") return "Liabilities and Equity";
	return level === "liabilities" ? "Parts of liabilities" : "Parts of equity";
}

/** Writes the whole of the level in the year at `year`, or `—` when the file lacks it. */
function formatTotal(view: FundingView, year: number): string {
	const total = view.totals[year] ?? null;
	const format = view.series[0]?.format;
	return total === null || format === undefined ? "—" : format(total);
}
