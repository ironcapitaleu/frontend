import { Bug, Lightbulb, TriangleAlert } from "lucide-react";

import type { FeedbackKind } from "@/lib/feedback/questionnaire";
import { cn } from "@/lib/utils";

const ICONS = {
	"looks-wrong": { Icon: TriangleAlert, color: "text-feedback-data" },
	broke: { Icon: Bug, color: "text-feedback-bug" },
	idea: { Icon: Lightbulb, color: "text-feedback-idea" },
} as const satisfies Record<FeedbackKind, { Icon: typeof Bug; color: string }>;

/** The props of {@link KindIcon}. */
export interface KindIconProps {
	/** The kind that the icon stands for. */
	kind: FeedbackKind;
	/** Names the icon for a screen reader. Leave it out next to text that names the kind. */
	label?: string;
}

/** The icon of a kind of feedback in its color: a warning sign, a bug or a light bulb. */
export function KindIcon({ kind, label }: KindIconProps) {
	const { Icon, color } = ICONS[kind];
	const className = cn("size-4 flex-none", color);
	return label === undefined ? (
		<Icon aria-hidden="true" className={className} />
	) : (
		<Icon role="img" aria-label={label} className={className} />
	);
}
