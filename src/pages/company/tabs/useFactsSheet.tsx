import * as React from "react";

import {
	type FactsChoice,
	ValueFactsSheet,
} from "../../../components/company/ValueFactsSheet";
import { useValueOrigins } from "../../../hooks/useValueOrigins";
import type {
	CompanyFile,
	ValueOrigin,
} from "../../../lib/company/companyFile";
import type { PeriodView } from "../../../lib/company/tabs";
import { type FactsFigure, valueFacts } from "./valueFacts";

const NO_ORIGINS: readonly ValueOrigin[] = [];

/**
 * Holds the {@link ValueFactsSheet} of a card. `show` opens the view of one
 * figure in the period that ends on `end`. `sheet` is the element to draw, or
 * `null` without a figure or a period. The first `show` loads the facts of the
 * company.
 */
export function useFactsSheet({
	file,
	view,
	figures,
	names,
	periods,
}: {
	file: CompanyFile;
	/** The block of `financials` that holds the values. */
	view: PeriodView;
	figures: readonly FactsFigure[];
	/** The key and the name of each figure, as the card names it. */
	names: readonly FactsChoice[];
	/** The end date and the label of each period with a value, newest first. */
	periods: readonly FactsChoice[];
}) {
	const [open, setOpen] = React.useState(false);
	const [wanted, setWanted] = React.useState(false);
	const { state, retry } = useValueOrigins(file, wanted);
	const [figureKey, setFigureKey] = React.useState<string | null>(null);
	const [chosenEnd, setChosenEnd] = React.useState<string | null>(null);
	// The other period view can draw another debt line, so a figure can be missing.
	const figure = figures.find(({ key }) => key === figureKey) ?? figures[0];
	// The other period view has other periods, so a choice can be missing.
	const end = (periods.find(({ key }) => key === chosenEnd) ?? periods[0])?.key;
	const show = (key: string, periodEnd: string) => {
		setFigureKey(key);
		setChosenEnd(periodEnd);
		setWanted(true);
		setOpen(true);
	};
	const sheet =
		figure === undefined || end === undefined ? null : (
			<ValueFactsSheet
				open={open}
				onOpenChange={setOpen}
				status={state.status}
				onRetry={retry}
				facts={valueFacts(
					file,
					state.status === "loaded" ? state.origins : NO_ORIGINS,
					view,
					figure,
					end,
				)}
				figures={names}
				figure={figure.key}
				onFigure={setFigureKey}
				periods={periods}
				period={end}
				onPeriod={setChosenEnd}
			/>
		);
	return { show, sheet };
}
