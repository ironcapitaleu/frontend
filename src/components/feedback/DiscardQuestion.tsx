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
 * "Discard" takes the focus, so Enter confirms. Escape keeps the report. An Enter that is held, or
 * pressed with ⌘, Ctrl or Alt, does nothing, because it belongs to the step before. The parent lays
 * the question and the buttons out in its own row.
 */
export function DiscardQuestion({
	onKeep,
	onDiscard,
	className,
}: DiscardQuestionProps) {
	const discardButton = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		discardButton.current?.focus();
	}, []);
	useEffect(() => {
		// The capture phase comes before the panel, which closes on Escape.
		const answerByKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				event.preventDefault();
				event.stopPropagation();
				onKeep();
			} else if (isShortcut(event, "Enter")) {
				event.preventDefault();
				onDiscard();
			} else if (event.key === "Enter" && !isPlainPress(event)) {
				event.preventDefault();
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
				ref={discardButton}
				type="button"
				variant="destructive"
				className="btn-tactile"
				aria-keyshortcuts="Enter"
				onClick={onDiscard}
			>
				Discard
				<KeyHint isStrong>Enter</KeyHint>
			</Button>
		</>
	);
}

/** Whether a key is pressed once and on its own, so it is neither held nor part of a shortcut. */
function isPlainPress(event: KeyboardEvent): boolean {
	return !(event.repeat || event.metaKey || event.ctrlKey || event.altKey);
}
