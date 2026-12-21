import {
	FEEDBACK_KINDS,
	type FeedbackKind,
	OTHER_CHOICE,
} from "./questionnaire";
import type { FeedbackAnswer, FeedbackCapture } from "./report";
import type { DraftScreenshot } from "./screenshots";

/** What the visitor has filled in for one kind. */
export interface KindDraft {
	readonly choices: readonly string[];
	readonly other: string;
	readonly detail: string;
	readonly reason: string;
}

/** What the visitor has filled in so far. The panel keeps it until the report is filed. */
export interface FeedbackDraft {
	readonly kinds: readonly FeedbackKind[];
	readonly answers: Readonly<Record<FeedbackKind, KindDraft>>;
	readonly note: string;
	readonly screenshots: readonly DraftScreenshot[];
}

const EMPTY_KIND: KindDraft = {
	choices: [],
	other: "",
	detail: "",
	reason: "",
};

/** The draft of a panel that opens for the first time: "Something looks wrong" is picked. */
export const EMPTY_DRAFT: FeedbackDraft = {
	kinds: ["looks-wrong"],
	answers: { "looks-wrong": EMPTY_KIND, broke: EMPTY_KIND, idea: EMPTY_KIND },
	note: "",
	screenshots: [],
};

/** The problems of a draft, by kind, and under `kinds` when no kind is picked. */
export type DraftProblems = Partial<Record<FeedbackKind | "kinds", string>>;

/**
 * The problems that keep a draft from being sent. A draft needs a kind, and each picked kind
 * needs a choice or a written answer. A picked "Other" needs its text.
 *
 * @param draft - The draft of the panel.
 */
export function draftProblems(draft: FeedbackDraft): DraftProblems {
	const problems: DraftProblems = {};
	if (draft.kinds.length === 0) {
		problems.kinds = "Pick what this is about.";
	}
	for (const kind of draft.kinds) {
		const answer = draft.answers[kind];
		const wroteNothing =
			answer.detail.trim() === "" && answer.reason.trim() === "";
		if (answer.choices.length === 0 && wroteNothing) {
			problems[kind] = "Pick an answer or write one.";
		} else if (
			answer.choices.includes(OTHER_CHOICE.id) &&
			answer.other.trim() === ""
		) {
			problems[kind] = "Describe the other answer.";
		}
	}
	return problems;
}

/**
 * The answers of a draft as a report sends them, in the order of the panel. The text of "Other"
 * is left out when the visitor took the choice back.
 *
 * @param draft - A draft with no {@link draftProblems}.
 */
export function draftAnswers(draft: FeedbackDraft): FeedbackAnswer[] {
	return FEEDBACK_KINDS.filter((kind) => draft.kinds.includes(kind)).map(
		(kind) => {
			const answer = draft.answers[kind];
			return {
				kind,
				choices: answer.choices,
				other: answer.choices.includes(OTHER_CHOICE.id) ? answer.other : "",
				detail: answer.detail,
				reason: answer.reason,
			};
		},
	);
}

/**
 * The captures of a draft as a report sends them: the note of each screenshot, in the order of
 * the panel.
 *
 * @param draft - The draft of the panel.
 */
export function draftCaptures(draft: FeedbackDraft): FeedbackCapture[] {
	return draft.screenshots.map((screenshot) => ({ note: screenshot.note }));
}
