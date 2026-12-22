import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { KeyHint } from "./KeyHint";

/** The props of {@link DiscardQuestion}. */
export interface DiscardQuestionProps {
	/** Called when the visitor keeps the report. */
	onKeep: () => void;
	/** Called when the visitor confirms the discard. */
	onDiscard: () => void;
	/** The key that confirms the discard, as the button names it. Left out, the button names none. */
	discardKey?: string;
	/** Classes for the question, such as its width in a row of buttons. */
	className?: string;
}

/** The question that asks the visitor to confirm a discard. */
const DISCARD_QUESTION = "Discard this report? You cannot get it back.";

/**
 * Asks the visitor to confirm a discard of the report, with "Keep report" and a red "Discard".
 * "Keep report" takes the focus, so Enter right after the first Discard keeps the report. The
 * parent lays the question and the buttons out in its own row.
 */
export function DiscardQuestion({
	onKeep,
	onDiscard,
	discardKey,
	className,
}: DiscardQuestionProps) {
	const keepButton = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		keepButton.current?.focus();
	}, []);
	return (
		<>
			<p role="alert" className={cn("text-sm", className)}>
				{DISCARD_QUESTION}
			</p>
			<Button
				ref={keepButton}
				type="button"
				variant="outline"
				className="btn-tactile max-sm:ml-auto"
				onClick={onKeep}
			>
				Keep report
			</Button>
			<Button
				type="button"
				variant="destructive"
				className="btn-tactile"
				aria-keyshortcuts={discardKey}
				onClick={onDiscard}
			>
				Discard
				{discardKey === undefined ? null : <KeyHint>{discardKey}</KeyHint>}
			</Button>
		</>
	);
}
