import { Suspense, useCallback, useState } from "react";

import { RouteErrorBoundary } from "@/components/status/RouteErrorBoundary";
import { pageOnDemand } from "@/lib/pages/pageOnDemand";
import { FeedbackLauncher } from "./FeedbackLauncher";
import type { FeedbackPanelProps } from "./FeedbackPanel";
import { useMarkKey } from "./useMarkKey";

/** The props of {@link Feedback}. */
export type FeedbackProps = Pick<
	FeedbackPanelProps,
	"open" | "onOpenChange" | "marking" | "onMarkingChange"
>;

const FeedbackPanelOnDemand = pageOnDemand<FeedbackProps>(() =>
	import("./FeedbackPanel").then(({ FeedbackPanel }) => ({
		default: FeedbackPanel,
	})),
);

/**
 * The Feedback button, and the feedback panel once the visitor asks for it. Most visitors only read,
 * so the code of the panel is not part of the page. The button and the M key work from the start,
 * and the button stays while the code loads. If the code does not load, the button stays, and the next
 * press on it loads the document again.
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

	const launcher = (onPress: () => void) => (
		<FeedbackLauncher isReportStarted={false} markCount={0} onPress={onPress} />
	);
	if (!isNeeded) return launcher(startMarking);
	return (
		<RouteErrorBoundary path="feedback" fallback={launcher}>
			<Suspense fallback={launcher(startMarking)}>
				<FeedbackPanelOnDemand {...props} />
			</Suspense>
		</RouteErrorBoundary>
	);
}
