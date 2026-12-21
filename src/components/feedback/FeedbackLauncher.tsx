import { MessageSquare } from "lucide-react";

/** The props of {@link FeedbackLauncher}. */
export interface FeedbackLauncherProps {
	/** Called when the visitor presses the button. */
	onPress: () => void;
}

/**
 * The round Feedback button in the bottom right corner of the screen. It stays in place while the
 * page scrolls, so the visitor starts feedback mode from where they read. The layout keeps room
 * under the page, so at the end of the page the button covers no content.
 */
export function FeedbackLauncher({ onPress }: FeedbackLauncherProps) {
	return (
		<button
			type="button"
			aria-label="Feedback"
			title="Feedback"
			onClick={onPress}
			className="btn-tactile fixed right-4 bottom-4 z-40 flex size-11 items-center justify-center rounded-full border border-border bg-popover text-muted-foreground shadow-lg transition-colors hover:text-foreground print:hidden"
		>
			<MessageSquare size={18} aria-hidden="true" />
		</button>
	);
}
