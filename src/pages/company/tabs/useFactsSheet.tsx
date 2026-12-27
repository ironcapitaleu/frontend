import * as React from "react";

import {
	type FactsChoice,
	type ValueFacts,
	ValueFactsSheet,
} from "../../../components/company/ValueFactsSheet";
import { useValueOrigins } from "../../../hooks/useValueOrigins";
import type {
	CompanyFile,
	CompanyOrigins,
} from "../../../lib/company/companyFile";
import { NO_ORIGINS } from "../../../lib/company/parseCompanyFile";
import type { FactsFigure } from "./valueFacts";

/**
 * Holds the {@link ValueFactsSheet} of a card. `show` opens the view of one
 * figure in one period. `sheet` is the element to draw, or
 * `null` without a figure or a period. The first `show` loads the facts of the
 * company.
 */
export function useFactsSheet({
	file,
	factsOf,
	figures,
	names,
	periods,
}: {
	file: CompanyFile;
	/** Returns the facts of `figure` in the period with the key `end`, from the origins that are `known`. */
	factsOf: (
		known: CompanyOrigins,
		figure: FactsFigure,
		end: string,
	) => ValueFacts | null;
	figures: readonly FactsFigure[];
	/** The key and the name of each figure, as the card names it. */
	names: readonly FactsChoice[];
	/** The key and the label of each period with a value, newest first. The key is the end date, or `TTM`. */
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
				facts={factsOf(
					state.status === "loaded" ? state.origins : NO_ORIGINS,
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
