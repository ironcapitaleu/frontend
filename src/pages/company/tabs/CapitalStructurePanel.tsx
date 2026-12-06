import * as React from "react";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Text } from "@/components/ui/text";
import {
	CardHeading,
	ChartCard,
	type TableOrder,
} from "../../../components/company/ChartCard";
import { PeriodBarChart } from "../../../components/company/PeriodBarChart";
import type { TabPanelProps } from "./index";
import {
	type CapitalCard,
	LADDER_HEADING,
	longTermDebtCard,
	maturityLadderCard,
	noLadderLine,
} from "./capitalStructureCards";

/**
 * The panel of Capital structure (DESIGN.md §8 "Capital Structure"): card
 * 5.1, the debt maturity ladder at the latest fiscal year end, and card 5.2,
 * the long-term debt at each fiscal year end. The tab is annual only. On a
 * desktop the cards fill two columns, and below 1024 px they stack in the
 * order of their numbers. A company with no ladder shows one line in card
 * 5.1 that says so.
 */
export function CapitalStructurePanel({ file }: TabPanelProps) {
	const ladder = React.useMemo(() => maturityLadderCard(file), [file]);
	const debt = React.useMemo(() => longTermDebtCard(file), [file]);
	return (
		<div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
			{ladder === null ? (
				<NoLadderCard line={noLadderLine(file)} />
			) : (
				<CapitalChart card={ladder} tableOrder="oldestFirst" />
			)}
			<CapitalChart card={debt} />
		</div>
	);
}

function CapitalChart({
	card,
	tableOrder,
}: {
	card: CapitalCard;
	tableOrder?: TableOrder;
}) {
	return (
		<ChartCard
			number={card.number}
			title={card.title}
			caption={card.caption}
			data={card.data}
			tableOrder={tableOrder}
			className="min-w-0"
			chart={
				<PeriodBarChart
					periods={card.data.periods}
					series={card.data.series}
					label={card.label}
				/>
			}
		/>
	);
}

/** Card 5.1 for a company whose latest fiscal year has no debt maturities. It draws no chart. */
function NoLadderCard({ line }: { line: string }) {
	const titleId = React.useId();
	return (
		<Card role="region" aria-labelledby={titleId} className="min-w-0">
			<CardHeader>
				<CardHeading
					id={titleId}
					number={LADDER_HEADING.number}
					title={LADDER_HEADING.title}
				/>
			</CardHeader>
			<CardContent>
				<Text font="sans" size="sm" className="text-left text-muted-foreground">
					{line}
				</Text>
			</CardContent>
		</Card>
	);
}
