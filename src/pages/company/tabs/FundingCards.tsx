import * as React from "react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ChartCard } from "../../../components/company/ChartCard";
import { PartsDonut } from "../../../components/company/PartsDonut";
import { PeriodBarChart } from "../../../components/company/PeriodBarChart";
import type { CompanyFile } from "../../../lib/company/companyFile";
import { yearCaption } from "./capitalStructureCards";
import {
	FUNDING_LEVELS,
	levelColors,
	type FundingLevel,
	type FundingSide,
	type FundingView,
	fundingRing,
	fundingView,
	openSide,
	ringName,
	shadeColor,
	sidesAfterPress,
} from "./fundingView";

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
					<PeriodBarChart
						periods={view.periods}
						series={view.series}
						pinned={pinned}
						layout={view.stacks ? "stacked" : "grouped"}
						colors={levelColors(level, view.series.length)}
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
 * Card 5.3: the parts of liabilities and equity at one fiscal year end, as a
 * ring, at the fiscal year at `year`. The switch, a slice or a legend entry
 * opens the parts of a side, and both sides can be open at once, so the
 * parts of the liabilities stand next to the equity.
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
	const view = React.useMemo(() => fundingRing(file, opened), [file, opened]);
	const period = view.periods[year];
	return (
		<ChartCard
			number="5.3"
			title="Liabilities and Equity in One Year"
			caption={yearCaption(file, year) ?? view.caption}
			data={view}
			className="min-w-0"
			chart={
				<div className="grid gap-4">
					<SidesSwitch value={opened} onChange={setOpened} />
					{period && (
						<PartsDonut
							label={`${ringName(opened)} at the end of ${period.label}`}
							total={formatTotal(view, year)}
							whole={view.totals[year] ?? null}
							format={view.series[0]?.format ?? String}
							parts={view.series.map((part) => ({
								key: part.key,
								name: part.name,
								value: part.points[year]?.value ?? null,
								color: shadeColor(part),
								opens: part.opens !== null,
							}))}
							onPartClick={(index) => {
								const side = view.series[index]?.side;
								if (side) setOpened((sides) => openSide(sides, side));
							}}
						/>
					)}
				</div>
			}
		/>
	);
}

/**
 * The switch of card 5.3. "Liabilities" and "Equity" open or close their
 * side on their own, and "Total" closes both. "Total" is pressed when no
 * side is open.
 */
function SidesSwitch({
	value,
	onChange,
}: {
	value: readonly FundingSide[];
	onChange: (sides: readonly FundingSide[]) => void;
}) {
	return (
		<ToggleGroup
			aria-label="Level"
			variant="outline"
			size="sm"
			multiple
			value={value.length === 0 ? ["total"] : [...value]}
			onValueChange={(next) => {
				onChange(sidesAfterPress(value, next));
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
	if (level === "total") return "Liabilities and equity";
	return level === "liabilities" ? "Parts of liabilities" : "Parts of equity";
}

/** Writes the whole of the level in the year at `year`, or `—` when the file lacks it. */
function formatTotal(view: FundingView, year: number): string {
	const total = view.totals[year] ?? null;
	const format = view.series[0]?.format;
	return total === null || format === undefined ? "—" : format(total);
}
