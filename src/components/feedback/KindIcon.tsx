import { Bug, Lightbulb, TriangleAlert } from "lucide-react";

import type { FeedbackKind } from "@/lib/feedback/questionnaire";

const ICONS = {
	"looks-wrong": TriangleAlert,
	broke: Bug,
	idea: Lightbulb,
} as const satisfies Record<FeedbackKind, typeof Bug>;

/** The props of {@link KindIcon}. */
export interface KindIconProps {
	/** The kind that the icon stands for. */
	kind: FeedbackKind;
	/** Names the icon for a screen reader. Leave it out next to text that names the kind. */
	label?: string;
}

/** The icon of a kind of feedback: a warning sign, a bug or a light bulb. */
export function KindIcon({ kind, label }: KindIconProps) {
	const Icon = ICONS[kind];
	return label === undefined ? (
		<Icon aria-hidden="true" className="size-4 flex-none" />
	) : (
		<Icon role="img" aria-label={label} className="size-4 flex-none" />
	);
}
