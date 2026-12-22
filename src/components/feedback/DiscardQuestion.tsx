import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";
import { isShortcut } from "@/lib/feedback/keys";
import { cn } from "@/lib/utils";

import { KeyHint } from "./KeyHint";

/** The props of {@link DiscardQuestion}. */
export interface DiscardQuestionProps {
	/** Called when the visitor keeps the report. */
	onKeep: () => void;
	/** Called when the visitor confirms the discard. */
	onDiscard: () => void;
	/** Classes for the question, such as its width in a row of buttons. */
	className?: string;
}

/** The question that asks the visitor to confirm a discard. */
const DISCARD_QUESTION = "Discard this report? You cannot get it back.";

/**
 * Asks the visitor to confirm a discard of the report, with "Keep report" and a red "Discard".
 * "Keep report" takes the focus, so Enter right after the first Discard keeps the report. Escape
 * keeps it too, and X confirms the discard. The parent lays the question and the buttons out in its
 * own row.
 */
export function DiscardQuestion({
	onKeep,
	onDiscard,
	className,
}: DiscardQuestionProps) {
	const keepButton = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		keepButton.current?.focus();
	}, []);
	useEffect(() => {
		// The capture phase comes before the panel, which closes on Escape.
		const answerByKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				onKeep();
			} else if (isShortcut(event, "x")) {
				event.preventDefault();
				onDiscard();
			}
		};
		window.addEventListener("keydown", answerByKey, true);
		return () => window.removeEventListener("keydown", answerByKey, true);
	}, [onKeep, onDiscard]);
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
				aria-keyshortcuts="Escape"
				onClick={onKeep}
			>
				Keep report
				<KeyHint>Esc</KeyHint>
			</Button>
			<Button
				type="button"
				variant="destructive"
				className="btn-tactile"
				aria-keyshortcuts="X"
				onClick={onDiscard}
			>
				Discard
				<KeyHint isOnColor>X</KeyHint>
			</Button>
		</>
	);
}
