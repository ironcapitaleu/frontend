import type { DraftMark } from "./marks";
import type { FeedbackKind } from "./questionnaire";
import {
	type FeedbackCapture,
	type FeedbackMark,
	MAX_MARK_TEXT_LENGTH,
} from "./report";
import type { DraftScreenshot } from "./screenshots";

/** What the visitor has filled in so far. The panel keeps it until the report is filed. */
export interface FeedbackDraft {
	/** What the note is about, or `null` when the visitor picked no kind. */
	readonly kind: FeedbackKind | null;
	readonly note: string;
	readonly screenshots: readonly DraftScreenshot[];
	readonly marks: readonly DraftMark[];
}

/** The draft of a panel that opens for the first time. */
export const EMPTY_DRAFT: FeedbackDraft = {
	kind: null,
	note: "",
	screenshots: [],
	marks: [],
};

/**
 * Whether the visitor has started a report: the draft holds a mark, a screenshot, a note, or a
 * kind.
 *
 * @param draft - The draft of the panel.
 */
export function isDraftStarted(draft: FeedbackDraft): boolean {
	return (
		draft.marks.length > 0 ||
		draft.screenshots.length > 0 ||
		draft.note.trim() !== "" ||
		draft.kind !== null
	);
}

/**
 * The kind of the note as a report sends it, or `null` when the draft has no note. A kind alone says
 * nothing, and it labels the whole report.
 *
 * @param draft - The draft of the panel.
 */
export function draftKind(draft: FeedbackDraft): FeedbackKind | null {
	return draft.note.trim() === "" ? null : draft.kind;
}

/**
 * Whether a draft says enough to be sent. It needs a mark or a note, because a screenshot alone
 * does not say what is on the visitor's mind.
 *
 * @param draft - The draft of the panel.
 */
export function isDraftReady(draft: FeedbackDraft): boolean {
	return draft.marks.length > 0 || draft.note.trim() !== "";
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
