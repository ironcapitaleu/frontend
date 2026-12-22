import { Pencil } from "lucide-react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
	FEEDBACK_KINDS,
	FEEDBACK_QUESTIONS,
	type FeedbackKind,
} from "@/lib/feedback/questionnaire";
import { MAX_MARK_TEXT_LENGTH } from "@/lib/feedback/report";

import { KindIcon } from "./KindIcon";

/** The props of {@link MarkLabels}. */
export interface MarkLabelsProps {
	/** The name in the field. */
	name: string;
	/** The name that the mark keeps when the field is empty. */
	defaultName: string;
	/** The picked kind, or `null` when the visitor picked none. */
	kind: FeedbackKind | null;
	onNameChange: (name: string) => void;
	onKindChange: (kind: FeedbackKind | null) => void;
	/** Called when Enter ends the name. */
	onNameDone: () => void;
}

/**
 * The name and the kind of a mark, at the top of its note. The name reads as a title, and a click
 * on it edits it. The visitor picks one kind or none, and a second press takes the pick back.
 */
export function MarkLabels({
	name,
	defaultName,
	kind,
	onNameChange,
	onKindChange,
	onNameDone,
}: MarkLabelsProps) {
	return (
		<>
			<label className="flex items-center gap-2 border-b border-transparent focus-within:border-foreground hover:border-border">
				<input
					type="text"
					aria-label="Name of the mark"
					autoComplete="off"
					maxLength={MAX_MARK_TEXT_LENGTH}
					placeholder={defaultName}
					value={name}
					onChange={(event) => onNameChange(event.target.value)}
					onKeyDown={(event) => {
						if (event.key === "Enter" && !event.metaKey && !event.ctrlKey) {
							event.preventDefault();
							onNameDone();
						}
					}}
					className="min-w-0 flex-1 bg-transparent text-base font-semibold text-ellipsis outline-none placeholder:text-muted-foreground"
				/>
				<Pencil
					aria-hidden="true"
					className="size-3.5 flex-none text-muted-foreground"
				/>
			</label>
			<ToggleGroup
				variant="outline"
				spacing={2}
				aria-label="Kind of feedback"
				className="w-full"
				value={kind === null ? [] : [kind]}
				onValueChange={([picked]) =>
					onKindChange((picked as FeedbackKind | undefined) ?? null)
				}
			>
				{FEEDBACK_KINDS.map((known) => (
					<ToggleGroupItem key={known} value={known} className="flex-1 gap-1.5">
						<KindIcon kind={known} />
						{FEEDBACK_QUESTIONS[known].shortTitle}
					</ToggleGroupItem>
				))}
			</ToggleGroup>
		</>
	);
}
