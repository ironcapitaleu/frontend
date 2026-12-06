import { ChevronLeft, ChevronRight } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ChartCard } from "../../../components/company/ChartCard";
import { PartsDonut } from "../../../components/company/PartsDonut";
import { PeriodBarChart } from "../../../components/company/PeriodBarChart";
import { seriesColor } from "../../../components/company/periodChart";
import type { CompanyFile } from "../../../lib/company/companyFile";
import {
	FUNDING_LEVELS,
	type FundingLevel,
	type FundingView,
	fundingView,
} from "./fundingView";

/**
 * Card 5.3: liabilities and equity at each fiscal year end, as bars. The
 * switch or a click on a bar of liabilities or equity opens its parts.
 * Liabilities stack, and the total and the equity draw side by side.
 */
export function FundingBarsCard({ file }: { file: CompanyFile }) {
	const [level, setLevel] = React.useState<FundingLevel>("total");
	const view = React.useMemo(() => fundingView(file, level), [file, level]);
	return (
		<ChartCard
			number="5.3"
			title="Liabilities and Equity"
			caption={view.caption}
			data={view}
			className="min-w-0"
			chart={
				<div className="grid gap-3">
					<LevelSwitch value={level} onChange={setLevel} />
					<PeriodBarChart
						periods={view.periods}
						series={view.series}
						layout={view.stacks ? "stacked" : "grouped"}
						label={levelName(level)}
						onBarClick={
							view.series.some(({ opens }) => opens !== null)
								? ({ series }) => {
										const opens = view.series[series]?.opens;
										if (opens) setLevel(opens);
									}
								: undefined
						}
					/>
				</div>
			}
		/>
	);
}

/**
 * Card 5.4: the parts of liabilities and equity at one fiscal year end, as a
 * ring. The latest year shows first. The stepper picks another, and the
 * level switch, a slice or a legend entry opens the parts of a side.
 */
export function FundingDonutCard({ file }: { file: CompanyFile }) {
	const [level, setLevel] = React.useState<FundingLevel>("total");
	const view = React.useMemo(() => fundingView(file, level), [file, level]);
	const latest = view.periods.length - 1;
	const [picked, setPicked] = React.useState<number | null>(null);
	const year = picked ?? latest;
	const period = view.periods[year];
	return (
		<ChartCard
			number="5.4"
			title="Liabilities and Equity in One Year"
			caption={view.caption}
			data={view}
			className="min-w-0"
			chart={
				<div className="grid gap-4">
					<LevelSwitch value={level} onChange={setLevel} />
					<YearStepper view={view} value={year} onChange={setPicked} />
					{period && (
						<PartsDonut
							label={`${levelName(level)} at the end of ${period.label}`}
							total={formatTotal(view, year)}
							format={view.series[0]?.format ?? String}
							parts={view.series.map((part, index) => ({
								key: part.key,
								name: part.name,
								value: part.points[year]?.value ?? null,
								color: seriesColor(index),
								opens: part.opens !== null,
							}))}
							onPartClick={(index) => {
								const opens = view.series[index]?.opens;
								if (opens) setLevel(opens);
							}}
						/>
					)}
				</div>
			}
		/>
	);
}

/** The switch of the level of a funding card. One level is always pressed. */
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

/** Steps card 5.4 through the fiscal years, one back or one ahead. */
function YearStepper({
	view,
	value,
	onChange,
}: {
	view: FundingView;
	value: number;
	onChange: (year: number) => void;
}) {
	const label = view.periods[value]?.label ?? "";
	return (
		<div className="flex items-center gap-2">
			<Button
				variant="outline"
				size="icon"
				className="btn-tactile"
				aria-label="Previous fiscal year"
				disabled={value <= 0}
				onClick={() => onChange(value - 1)}
			>
				<ChevronLeft aria-hidden="true" />
			</Button>
			<output
				aria-live="polite"
				className="min-w-20 text-center font-monospace text-sm"
			>
				{label}
			</output>
			<Button
				variant="outline"
				size="icon"
				className="btn-tactile"
				aria-label="Next fiscal year"
				disabled={value >= view.periods.length - 1}
				onClick={() => onChange(value + 1)}
			>
				<ChevronRight aria-hidden="true" />
			</Button>
		</div>
	);
}

/** Names a level for a screen reader, such as `Parts of liabilities`. */
function levelName(level: FundingLevel): string {
	if (level === "total") return "Liabilities and equity";
	return level === "liabilities" ? "Parts of liabilities" : "Parts of equity";
}

/** Writes the whole of the level in the year at `year`, or `—` when the file lacks it. */
function formatTotal(view: FundingView, year: number): string {
	const total = view.totals[year] ?? null;
	const format = view.series[0]?.format;
	return total === null || format === undefined ? "—" : format(total);
}
