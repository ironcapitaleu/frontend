import { Suspense, useCallback, useState } from "react";

import { pageOnDemand } from "@/lib/pages/pageOnDemand";
import { FeedbackLauncher } from "./FeedbackLauncher";
import type { FeedbackPanelProps } from "./FeedbackPanel";
import { useMarkKey } from "./useMarkKey";

/** The props of {@link Feedback}. */
export type FeedbackProps = Pick<
	FeedbackPanelProps,
	"open" | "onOpenChange" | "marking" | "onMarkingChange"
>;

/** Stands in for a panel whose code did not load. Only a new document can load it again. */
function PanelNotLoaded() {
	return (
		<FeedbackLauncher
			isReportStarted={false}
			markCount={0}
			onPress={() => window.location.reload()}
		/>
	);
}

const FeedbackPanelOnDemand = pageOnDemand<FeedbackProps>(() =>
	import("./FeedbackPanel").then(
		({ FeedbackPanel }) => ({ default: FeedbackPanel }),
		() => ({ default: PanelNotLoaded }),
	),
);

/**
 * The Feedback button, and the feedback panel once the visitor asks for it. Most visitors only read,
 * so the code of the panel is not part of the page. The button and the M key work from the start,
 * and the button stays while the code loads. If the code does not load, the next press loads the
 * document again.
 */
export function Feedback(props: FeedbackProps) {
	const { open, marking, onMarkingChange } = props;
	// The panel stays after the first use, because it holds the draft.
	const [isNeeded, setIsNeeded] = useState(false);
	if (!isNeeded && (open || marking)) setIsNeeded(true);
	const startMarking = useCallback(
		() => onMarkingChange(true),
		[onMarkingChange],
	);
	useMarkKey(!isNeeded, startMarking);

	const launcher = (
		<FeedbackLauncher
			isReportStarted={false}
			markCount={0}
			onPress={startMarking}
		/>
	);
	if (!isNeeded) return launcher;
	return (
		<Suspense fallback={launcher}>
			<FeedbackPanelOnDemand {...props} />
		</Suspense>
	);
}
