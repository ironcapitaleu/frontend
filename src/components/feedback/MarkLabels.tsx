import { Pencil } from "lucide-react";

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
	FEEDBACK_KINDS,
	FEEDBACK_QUESTIONS,
	type FeedbackKind,
} from "@/lib/feedback/questionnaire";
import { MAX_MARK_TEXT_LENGTH } from "@/lib/feedback/report";
import { cn } from "@/lib/utils";

import { KindIcon } from "./KindIcon";

/** The picked kind takes a tint and a border in the color of its icon. */
const PICKED = {
	"looks-wrong":
		"data-pressed:border-feedback-data data-pressed:bg-feedback-data/15 data-pressed:hover:bg-feedback-data/20",
	broke:
		"data-pressed:border-feedback-bug data-pressed:bg-feedback-bug/15 data-pressed:hover:bg-feedback-bug/20",
	idea: "data-pressed:border-feedback-idea data-pressed:bg-feedback-idea/15 data-pressed:hover:bg-feedback-idea/20",
} as const satisfies Record<FeedbackKind, string>;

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
 * The name and the kind of a mark. The name reads as a title, and a click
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
				{/* A hidden copy of the name sets the width of the field, so the pencil follows the text. */}
				<span className="inline-grid min-w-0 text-base font-semibold">
					<span
						aria-hidden="true"
						className="invisible col-start-1 row-start-1 overflow-hidden whitespace-pre"
					>
						{name || defaultName}
					</span>
					<input
						type="text"
						// Without a size, a field is at least twenty characters wide.
						size={1}
						aria-label="Name of the mark"
						autoComplete="off"
						maxLength={MAX_MARK_TEXT_LENGTH}
						placeholder={defaultName}
						value={name}
						onChange={(event) => onNameChange(event.target.value)}
						onKeyDown={(event) => {
							// Enter also confirms a word of an input method, such as a Japanese one.
							if (
								event.key === "Enter" &&
								!event.metaKey &&
								!event.ctrlKey &&
								!event.nativeEvent.isComposing
							) {
								event.preventDefault();
								onNameDone();
							}
						}}
						className="col-start-1 row-start-1 w-full min-w-0 bg-transparent text-ellipsis outline-none placeholder:text-muted-foreground"
					/>
				</span>
				<Pencil
					aria-hidden="true"
					className="size-3.5 flex-none text-muted-foreground"
				/>
			</label>
			<ToggleGroup
				variant="outline"
				spacing={2}
				aria-label="Kind of feedback"
				className="w-full flex-wrap *:grow"
				value={kind === null ? [] : [kind]}
				onValueChange={([picked]) =>
					onKindChange((picked as FeedbackKind | undefined) ?? null)
				}
			>
				{FEEDBACK_KINDS.map((known) => (
					<ToggleGroupItem
						key={known}
						value={known}
						className={cn(
							"gap-1.5 px-1.5 sm:px-3 data-pressed:text-foreground",
							PICKED[known],
						)}
					>
						<KindIcon kind={known} />
						{FEEDBACK_QUESTIONS[known].shortTitle}
					</ToggleGroupItem>
				))}
			</ToggleGroup>
		</>
	);
}
