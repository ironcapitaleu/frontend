import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import {
	FEEDBACK_KINDS,
	FEEDBACK_QUESTIONS,
	type FeedbackKind,
} from "@/lib/feedback/questionnaire";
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

/** The props of {@link KindPicker}. */
export interface KindPickerProps {
	/** The picked kind, or `null` when the visitor picked none. */
	kind: FeedbackKind | null;
	onChange: (kind: FeedbackKind | null) => void;
}

/**
 * One button for each kind of feedback, with its icon. The visitor picks one kind or none, and a
 * second press takes the pick back.
 */
export function KindPicker({ kind, onChange }: KindPickerProps) {
	return (
		<ToggleGroup
			variant="outline"
			spacing={2}
			aria-label="Kind of feedback"
			className="w-full flex-wrap *:grow"
			value={kind === null ? [] : [kind]}
			onValueChange={([picked]) =>
				onChange((picked as FeedbackKind | undefined) ?? null)
			}
		>
			{FEEDBACK_KINDS.map((known) => (
				<ToggleGroupItem
					key={known}
					value={known}
					className={cn(
						"btn-tactile gap-1.5 px-1 max-md:h-11 sm:px-3 data-pressed:text-foreground",
						PICKED[known],
					)}
				>
					<KindIcon kind={known} />
					{FEEDBACK_QUESTIONS[known].shortTitle}
				</ToggleGroupItem>
			))}
		</ToggleGroup>
	);
}
