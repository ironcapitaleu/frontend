import { MessageSquare } from "lucide-react";
import type { Ref } from "react";

/** The props of {@link FeedbackLauncher}. */
export interface FeedbackLauncherProps {
	/** Whether the visitor has started a report that is not sent yet. */
	isReportStarted: boolean;
	/** The number of marks of the started report. */
	markCount: number;
	/** Called when the visitor presses the button. */
	onPress: () => void;
	/** The button, so the parent can give it the focus. */
	ref?: Ref<HTMLButtonElement>;
}

/**
 * The round Feedback button in the bottom right corner of the screen. It stays in place while the
 * page scrolls, so the visitor starts feedback mode from where they read. The layout keeps room
 * under the page, so at the end of the page the button covers no content. While a report is
 * started, a badge on the button counts its marks, or shows a dot for a report with none, and a
 * press resumes the report. With no started report, the tooltip names M, the key that starts
 * feedback mode.
 */
export function FeedbackLauncher({
	isReportStarted,
	markCount,
	onPress,
	ref,
}: FeedbackLauncherProps) {
	const label = !isReportStarted
		? "Feedback"
		: `Resume your report${markCount === 0 ? "" : markCount === 1 ? ", 1 mark" : `, ${markCount} marks`}`;
	return (
		<button
			ref={ref}
			type="button"
			aria-label={label}
			title={isReportStarted ? label : `${label} (M)`}
			aria-keyshortcuts={isReportStarted ? undefined : "M"}
			onClick={onPress}
			onKeyDown={(event) => {
				// The Enter that confirmed a discard is sometimes still held when this button takes
				// the focus.
				if (event.key === "Enter" && event.repeat) {
					event.preventDefault();
				}
			}}
			className="btn-tactile fixed right-4 bottom-4 z-40 flex size-11 items-center justify-center rounded-full border border-border bg-popover text-muted-foreground shadow-lg transition-colors hover:text-foreground print:hidden"
		>
			<MessageSquare size={18} aria-hidden="true" />
			{isReportStarted ? (
				<span
					aria-hidden="true"
					className={
						markCount === 0
							? "absolute top-0.5 right-0.5 size-2.5 rounded-full bg-foreground"
							: "absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1 font-monospace text-xs text-background"
					}
				>
					{markCount === 0 ? null : markCount}
				</span>
			) : null}
		</button>
	);
}
