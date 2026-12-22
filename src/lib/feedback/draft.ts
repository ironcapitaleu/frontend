import {
	FEEDBACK_KINDS,
	type FeedbackKind,
	OTHER_CHOICE,
} from "./questionnaire";
import type { DraftMark } from "./marks";
import {
	type FeedbackAnswer,
	type FeedbackCapture,
	type FeedbackMark,
	MAX_MARK_TEXT_LENGTH,
} from "./report";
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
	readonly marks: readonly DraftMark[];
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
	marks: [],
};

/**
 * Whether the visitor has started a report: the draft holds a mark, a screenshot, an answer, a
 * note, or kinds other than the first pick.
 *
 * @param draft - The draft of the panel.
 */
export function isDraftStarted(draft: FeedbackDraft): boolean {
	return (
		draft.marks.length > 0 ||
		draft.screenshots.length > 0 ||
		draft.note.trim() !== "" ||
		draft.kinds.join() !== EMPTY_DRAFT.kinds.join() ||
		FEEDBACK_KINDS.some((kind) => !isEmpty(draft.answers[kind]))
	);
}

/** The problems of a draft, by kind, and under `kinds` when no kind is picked. */
export type DraftProblems = Partial<Record<FeedbackKind | "kinds", string>>;

/**
 * The problems that keep a draft from being sent. A draft needs a kind, and each picked kind
 * needs a choice or a written answer. A picked "Other" needs its text. A draft with marks has
 * said what is wrong, so it needs no kind, and it accepts a picked kind with no answer.
 *
 * @param draft - The draft of the panel.
 */
export function draftProblems(draft: FeedbackDraft): DraftProblems {
	const problems: DraftProblems = {};
	const hasMarks = draft.marks.length > 0;
	if (draft.kinds.length === 0 && !hasMarks) {
		problems.kinds = "Pick what this is about.";
	}
	for (const kind of draft.kinds) {
		const answer = draft.answers[kind];
		if (isEmpty(answer)) {
			if (!hasMarks) {
				problems[kind] = "Pick an answer or write one.";
			}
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
 * is left out when the visitor took the choice back. A picked kind with nothing filled in is left
 * out, as a draft with marks allows it.
 *
 * @param draft - A draft with no {@link draftProblems}.
 */
export function draftAnswers(draft: FeedbackDraft): FeedbackAnswer[] {
	return FEEDBACK_KINDS.filter(
		(kind) => draft.kinds.includes(kind) && !isEmpty(draft.answers[kind]),
	).map((kind) => {
		const answer = draft.answers[kind];
		return {
			kind,
			choices: answer.choices,
			other: answer.choices.includes(OTHER_CHOICE.id) ? answer.other : "",
			detail: answer.detail,
			reason: answer.reason,
		};
	});
}

/**
 * The captures of a draft as a report sends them: the note of each screenshot, in the order of
 * the panel, then an empty note for the screenshot of each mark that has one.
 *
 * @param draft - The draft of the panel.
 */
export function draftCaptures(draft: FeedbackDraft): FeedbackCapture[] {
	return [
		...draft.screenshots.map((screenshot) => ({ note: screenshot.note })),
		...markImages(draft).map(() => ({ note: "" })),
	];
}

/**
 * The images of a draft in the order of {@link draftCaptures}: the screenshots, then the
 * screenshots of the marks.
 *
 * @param draft - The draft of the panel.
 */
export function draftImages(draft: FeedbackDraft): Blob[] {
	return [
		...draft.screenshots.map((screenshot) => screenshot.image),
		...markImages(draft),
	];
}

/**
 * The marks of a draft as a report sends them, in the order the visitor made them. A mark with a
 * screenshot points at its place in {@link draftCaptures}.
 *
 * @param draft - The draft of the panel.
 */
export function draftMarks(draft: FeedbackDraft): FeedbackMark[] {
	const withImage = draft.marks.filter((mark) => mark.image !== null);
	return draft.marks.map((mark) => {
		const capture =
			mark.image === null
				? null
				: draft.screenshots.length + withImage.indexOf(mark);
		return {
			page: mark.page,
			seen: mark.seen,
			value: mark.value,
			selector: mark.selector,
			label: mark.label.slice(0, MAX_MARK_TEXT_LENGTH),
			name: mark.name.slice(0, MAX_MARK_TEXT_LENGTH),
			kind: mark.kind,
			note: mark.note,
			capture,
		};
	});
}

function markImages(draft: FeedbackDraft): Blob[] {
	return draft.marks.flatMap((mark) =>
		mark.image === null ? [] : [mark.image],
	);
}

function isEmpty(answer: KindDraft): boolean {
	return (
		answer.choices.length === 0 &&
		answer.detail.trim() === "" &&
		answer.reason.trim() === ""
	);
}
