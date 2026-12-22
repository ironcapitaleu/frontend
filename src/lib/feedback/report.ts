import {
	FEEDBACK_KINDS,
	FEEDBACK_QUESTIONS,
	type FeedbackKind,
	OTHER_CHOICE,
} from "./questionnaire";

/** The answers of one kind of a report, as the panel asks them. */
export interface FeedbackAnswer {
	readonly kind: FeedbackKind;
	/** The IDs of the picked choices of the kind. */
	readonly choices: readonly string[];
	/** The text of the "Other" choice, or empty when the visitor did not pick it. */
	readonly other: string;
	/** The written answer to the detail question of the kind. */
	readonly detail: string;
	/** The answer to the second question of the kind, or empty when the kind asks none. */
	readonly reason: string;
}

/**
 * One capture of a report: the note the visitor wrote for one screenshot. The screenshot of a mark
 * is a capture with an empty note.
 */
export interface FeedbackCapture {
	readonly note: string;
}

/**
 * One mark of a report: a value or an area the visitor pointed at on a page, with their note
 * about it.
 */
export interface FeedbackMark {
	/** The path and query of the page, such as `/companies/AAPL?view=quarterly`, with no space and no host. */
	readonly page: string;
	/** How the page looked when the visitor marked it: the theme, the window size and the time. */
	readonly seen: string;
	/**
	 * The text of the marked element, of at most `MAX_MARK_TEXT_LENGTH` characters, or empty when
	 * the mark holds whole parts of the page, such as a card or a chart.
	 */
	readonly value: string;
	/** A CSS selector that finds the marked element again, of at most `MAX_MARK_TEXT_LENGTH` characters. */
	readonly selector: string;
	/** Where the marked element sits, in the words of the page, or empty when the page names nothing. */
	readonly label: string;
	/** The name the visitor gave the mark, or empty when they gave none. */
	readonly name: string;
	/** What the mark is about, or `null` when the visitor picked no kind. */
	readonly kind: FeedbackKind | null;
	/** The answer to `MARK_QUESTION`, of at most `MAX_MARK_TEXT_LENGTH` characters. */
	readonly note: string;
	/** The index in `captures` of the screenshot of the mark, or `null` when it has none. */
	readonly capture: number | null;
}

/**
 * A feedback report as the panel sends it, checked once where it enters the
 * function. The screenshots travel as files next to it, in the order of
 * `captures`.
 */
export interface FeedbackReport {
	/** What the note is about, or `null` when the visitor picked no kind. */
	readonly kind: FeedbackKind | null;
	/**
	 * The answers to guided questions, one per kind. Only a panel from an older bundle, still open
	 * in a tab, sends any. A report without answers has a mark or a note.
	 */
	readonly answers: readonly FeedbackAnswer[];
	/** What the visitor wrote in the panel. It can be empty when the report has marks or answers. */
	readonly note: string;
	readonly captures: readonly FeedbackCapture[];
	/** The values and areas the visitor marked on the pages, in the order they marked them. */
	readonly marks: readonly FeedbackMark[];
	/** The facts of the page, such as the theme and the URL. The panel sends them without showing them. */
	readonly context: Readonly<Record<string, string>>;
	readonly consoleErrors: readonly string[];
	readonly failedRequests: readonly string[];
	/** The Turnstile token of the panel. */
	readonly humanToken: string;
}

/** The answer of the function. The panel picks its toast from it. */
export type FeedbackOutcome =
	"filed" | "invalid" | "not-human" | "limited" | "failed";

/** Every {@link FeedbackOutcome}, for a check of an answer that comes over the network. */
export const FEEDBACK_OUTCOMES: readonly FeedbackOutcome[] = [
	"filed",
	"invalid",
	"not-human",
	"limited",
	"failed",
];

/** The most characters of the note of a report, and of one written answer. */
export const MAX_NOTE_LENGTH = 2000;
/** The most screenshots that a visitor adds to one report, apart from the screenshots of marks. */
export const MAX_CAPTURES = 6;
/** The most bytes of one screenshot. */
export const MAX_SCREENSHOT_BYTES = 2 * 1024 * 1024;
/** The image types a screenshot can have. */
export const SCREENSHOT_TYPES: readonly string[] = [
	"image/png",
	"image/jpeg",
	"image/webp",
];
/** The most marks of one report. */
export const MAX_MARKS = 10;
/** The most bytes of the screenshot of one mark, a small crop around the marked element. */
export const MAX_MARK_CAPTURE_BYTES = 512 * 1024;
/** The most characters of each text of one mark: its page, value, selector, label, name and note. */
export const MAX_MARK_TEXT_LENGTH = 500;
/** The most characters of the note of one capture, and of the text of "Other". */
export const MAX_CAPTURE_NOTE_LENGTH = 500;
/** The most entries of the context, and the most lines of each log list. */
export const MAX_ENTRIES = 40;
/** The most characters of one context value or one log line. */
export const MAX_ENTRY_LENGTH = 500;

/** The rule that a report breaks. One variant per rule of {@link parseFeedbackReport}. */
export type InvalidFeedbackReportReason =
	| "not-an-object"
	| "bad-kind"
	| "bad-answers"
	| "empty-answer"
	| "bad-note"
	| "note-too-long"
	| "bad-captures"
	| "bad-marks"
	| "bad-context"
	| "bad-log"
	| "missing-human-token";

/** A report that breaks a rule of {@link parseFeedbackReport}. */
export class InvalidFeedbackReport extends Error {
	readonly reason: InvalidFeedbackReportReason;

	constructor(reason: InvalidFeedbackReportReason) {
		super(
			`[InvalidFeedbackReport] The feedback report breaks a rule, Reason: '${reason}'`,
		);
		this.name = "InvalidFeedbackReport";
		this.reason = reason;
	}
}

/**
 * Checks the JSON part of a request against the rules of a report. Returns the
 * report without the spaces at the ends of its texts, and with a line feed for
 * each line ending the visitor wrote. A report answers
 * each kind once, and each answer picks a choice or holds a written answer. A
 * report with marks or a note can leave out the answers. Each mark has a note, and points
 * at its own screenshot or at none. A report holds up to `MAX_CAPTURES`
 * screenshots that no mark points at. A report without the `marks` field has none.
 * A mark without a label or a name has an empty one, and a mark without a kind
 * has `null`.
 *
 * @param input - The value that `JSON.parse` returned.
 * @throws {InvalidFeedbackReport} When the input breaks a rule.
 */
export function parseFeedbackReport(input: unknown): FeedbackReport {
	if (!isRecord(input)) {
		throw new InvalidFeedbackReport("not-an-object");
	}
	const captures = parseCaptures(input.captures);
	const marks = parseMarks(input.marks, captures.length);
	if (captures.length - marks.filter(hasCapture).length > MAX_CAPTURES) {
		throw new InvalidFeedbackReport("bad-captures");
	}
	if (typeof input.note !== "string") {
		throw new InvalidFeedbackReport("bad-note");
	}
	const note = writtenText(input.note);
	if (note.length > MAX_NOTE_LENGTH) {
		throw new InvalidFeedbackReport("note-too-long");
	}
	const answers = parseAnswers(input.answers, marks.length > 0 || note !== "");
	// A panel from an older bundle, still open in a tab, leaves out the kind.
	const { kind = null } = input;
	if (!isKindOrNone(kind)) {
		throw new InvalidFeedbackReport("bad-kind");
	}
	if (typeof input.humanToken !== "string" || input.humanToken === "") {
		throw new InvalidFeedbackReport("missing-human-token");
	}
	return {
		kind,
		answers,
		note,
		captures,
		marks,
		context: parseContext(input.context),
		consoleErrors: parseLog(input.consoleErrors),
		failedRequests: parseLog(input.failedRequests),
		humanToken: input.humanToken,
	};
}

function parseAnswers(input: unknown, canBeEmpty: boolean): FeedbackAnswer[] {
	if (!Array.isArray(input) || (input.length === 0 && !canBeEmpty)) {
		throw new InvalidFeedbackReport("bad-answers");
	}
	const answers = input.map(parseAnswer);
	const kinds = new Set(answers.map((answer) => answer.kind));
	if (kinds.size !== answers.length) {
		throw new InvalidFeedbackReport("bad-answers");
	}
	return answers;
}

function parseAnswer(input: unknown): FeedbackAnswer {
	const fits =
		isRecord(input) &&
		FEEDBACK_KINDS.includes(input.kind as FeedbackKind) &&
		isTextList(input.choices) &&
		typeof input.other === "string" &&
		input.other.length <= MAX_CAPTURE_NOTE_LENGTH &&
		typeof input.detail === "string" &&
		input.detail.length <= MAX_NOTE_LENGTH &&
		typeof input.reason === "string" &&
		input.reason.length <= MAX_NOTE_LENGTH;
	if (!fits) {
		throw new InvalidFeedbackReport("bad-answers");
	}
	const kind = input.kind as FeedbackKind;
	const choices = input.choices as string[];
	const known = FEEDBACK_QUESTIONS[kind].choices.map((choice) => choice.id);
	const other = writtenText(input.other as string);
	const picksOther = choices.includes(OTHER_CHOICE.id);
	if (
		!choices.every((choice) => known.includes(choice)) ||
		new Set(choices).size !== choices.length ||
		picksOther !== (other !== "")
	) {
		throw new InvalidFeedbackReport("bad-answers");
	}
	const reason = writtenText(input.reason as string);
	if (FEEDBACK_QUESTIONS[kind].reasonQuestion === null && reason !== "") {
		throw new InvalidFeedbackReport("bad-answers");
	}
	const detail = writtenText(input.detail as string);
	if (choices.length === 0 && detail === "" && reason === "") {
		throw new InvalidFeedbackReport("empty-answer");
	}
	return { kind, choices, other, detail, reason };
}

function isTextList(input: unknown): input is string[] {
	return (
		Array.isArray(input) && input.every((item) => typeof item === "string")
	);
}

function parseCaptures(input: unknown): FeedbackCapture[] {
	if (!Array.isArray(input) || input.length > MAX_CAPTURES + MAX_MARKS) {
		throw new InvalidFeedbackReport("bad-captures");
	}
	return input.map((capture) => {
		const note = isRecord(capture) ? capture.note : null;
		if (typeof note !== "string" || note.length > MAX_CAPTURE_NOTE_LENGTH) {
			throw new InvalidFeedbackReport("bad-captures");
		}
		return { note: writtenText(note) };
	});
}

function hasCapture(mark: FeedbackMark): boolean {
	return mark.capture !== null;
}

function parseMarks(input: unknown, captureCount: number): FeedbackMark[] {
	// A panel from an older bundle, still open in a tab, leaves out the field.
	if (input === undefined) {
		return [];
	}
	if (!Array.isArray(input) || input.length > MAX_MARKS) {
		throw new InvalidFeedbackReport("bad-marks");
	}
	const marks = input.map((mark) => parseMark(mark, captureCount));
	const captures = marks.flatMap((mark) =>
		mark.capture === null ? [] : [mark.capture],
	);
	if (new Set(captures).size !== captures.length) {
		throw new InvalidFeedbackReport("bad-marks");
	}
	return marks;
}

function parseMark(input: unknown, captureCount: number): FeedbackMark {
	// A panel from an older bundle, still open in a tab, leaves out these three fields.
	const { label = "", name = "", kind = null } = isRecord(input) ? input : {};
	const fits =
		isRecord(input) &&
		isShortText(input.page) &&
		PAGE_PATH.test(input.page) &&
		typeof input.seen === "string" &&
		SEEN.test(input.seen) &&
		isShortText(input.value) &&
		isShortText(input.selector) &&
		input.selector.trim() !== "" &&
		isShortText(input.note) &&
		input.note.trim() !== "" &&
		isShortText(label) &&
		isShortText(name) &&
		isKindOrNone(kind) &&
		(input.capture === null ||
			(Number.isInteger(input.capture) &&
				(input.capture as number) >= 0 &&
				(input.capture as number) < captureCount));
	if (!fits) {
		throw new InvalidFeedbackReport("bad-marks");
	}
	return {
		page: input.page as string,
		seen: input.seen as string,
		value: (input.value as string).trim(),
		selector: (input.selector as string).trim(),
		label: oneLine(label as string),
		name: oneLine(name as string),
		kind,
		note: writtenText(input.note as string),
		capture: input.capture as number | null,
	};
}

/** How the page looked when the visitor marked it, in the one form the page writes. */
const SEEN =
	/^(dark|light) theme, \d{1,5} × \d{1,5} window, \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;

/**
 * A path on this site: one leading slash, no slash or backslash after it, and no whitespace. A
 * browser reads `//host` and `/\host` as another host.
 */
const PAGE_PATH = /^\/(?![/\\])\S*$/;

function isKindOrNone(input: unknown): input is FeedbackKind | null {
	return input === null || FEEDBACK_KINDS.includes(input as FeedbackKind);
}

function isShortText(input: unknown): input is string {
	return typeof input === "string" && input.length <= MAX_MARK_TEXT_LENGTH;
}

function parseContext(input: unknown): Record<string, string> {
	if (!isRecord(input)) {
		throw new InvalidFeedbackReport("bad-context");
	}
	const entries = Object.entries(input);
	const fits = entries.every(
		([field, value]) =>
			field.length <= MAX_ENTRY_LENGTH &&
			typeof value === "string" &&
			value.length <= MAX_ENTRY_LENGTH,
	);
	if (entries.length > MAX_ENTRIES || !fits) {
		throw new InvalidFeedbackReport("bad-context");
	}
	return Object.fromEntries(entries) as Record<string, string>;
}

function parseLog(input: unknown): string[] {
	const fits =
		Array.isArray(input) &&
		input.length <= MAX_ENTRIES &&
		input.every(
			(line) => typeof line === "string" && line.length <= MAX_ENTRY_LENGTH,
		);
	if (!fits) {
		throw new InvalidFeedbackReport("bad-log");
	}
	return input;
}

function isRecord(input: unknown): input is Record<string, unknown> {
	return typeof input === "object" && input !== null && !Array.isArray(input);
}

/** A text on one line, such as the title of a mark, which a heading of the issue repeats. */
function oneLine(raw: string): string {
	return raw.replaceAll(/\s+/g, " ").trim();
}

/**
 * A text the visitor wrote, without the space around it. Each line ending becomes a line feed,
 * because Markdown also ends a line at a lone carriage return.
 */
function writtenText(raw: string): string {
	return raw.replaceAll(/\r\n?/g, "\n").trim();
}
