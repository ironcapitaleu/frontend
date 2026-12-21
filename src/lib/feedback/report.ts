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

/** One capture of a report: the note the visitor wrote for one screenshot. */
export interface FeedbackCapture {
	readonly note: string;
}

/**
 * A feedback report as the panel sends it, checked once where it enters the
 * function. The screenshots travel as files next to it, in the order of
 * `captures`.
 */
export interface FeedbackReport {
	/** One answer per picked kind, in the order of the panel. */
	readonly answers: readonly FeedbackAnswer[];
	/** The answer to "Anything else?". It can be empty. */
	readonly note: string;
	readonly captures: readonly FeedbackCapture[];
	/** The facts of the page, such as the theme and the URL. The panel sends them without showing them. */
	readonly context: Readonly<Record<string, string>>;
	readonly consoleErrors: readonly string[];
	readonly failedRequests: readonly string[];
	/** The Turnstile token of the panel. */
	readonly humanToken: string;
}

/** The answer of the function. The panel picks its toast from it. */
export type FeedbackOutcome =
	| "filed"
	| "invalid"
	| "not-human"
	| "limited"
	| "failed";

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
/** The most captures of one report. */
export const MAX_CAPTURES = 6;
/** The most bytes of one screenshot. */
export const MAX_SCREENSHOT_BYTES = 2 * 1024 * 1024;
/** The image types a screenshot can have. */
export const SCREENSHOT_TYPES: readonly string[] = [
	"image/png",
	"image/jpeg",
	"image/webp",
];
/** The most characters of the note of one capture, and of the text of "Other". */
export const MAX_CAPTURE_NOTE_LENGTH = 500;
/** The most entries of the context, and the most lines of each log list. */
export const MAX_ENTRIES = 40;
/** The most characters of one context value or one log line. */
export const MAX_ENTRY_LENGTH = 500;

/** The rule that a report breaks. One variant per rule of {@link parseFeedbackReport}. */
export type InvalidFeedbackReportReason =
	| "not-an-object"
	| "bad-answers"
	| "empty-answer"
	| "bad-note"
	| "note-too-long"
	| "bad-captures"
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
 * Checks the JSON part of a request against the rules of a report, and returns
 * the report with the spaces at the ends of its texts removed. A report answers
 * each kind once, and each answer picks a choice or holds a written answer.
 *
 * @param input - The value that `JSON.parse` returned.
 * @throws {InvalidFeedbackReport} When the input breaks a rule.
 */
export function parseFeedbackReport(input: unknown): FeedbackReport {
	if (!isRecord(input)) {
		throw new InvalidFeedbackReport("not-an-object");
	}
	const answers = parseAnswers(input.answers);
	if (typeof input.note !== "string") {
		throw new InvalidFeedbackReport("bad-note");
	}
	const note = input.note.trim();
	if (note.length > MAX_NOTE_LENGTH) {
		throw new InvalidFeedbackReport("note-too-long");
	}
	if (typeof input.humanToken !== "string" || input.humanToken === "") {
		throw new InvalidFeedbackReport("missing-human-token");
	}
	return {
		answers,
		note,
		captures: parseCaptures(input.captures),
		context: parseContext(input.context),
		consoleErrors: parseLog(input.consoleErrors),
		failedRequests: parseLog(input.failedRequests),
		humanToken: input.humanToken,
	};
}

function parseAnswers(input: unknown): FeedbackAnswer[] {
	if (!Array.isArray(input) || input.length === 0) {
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
	const other = (input.other as string).trim();
	const picksOther = choices.includes(OTHER_CHOICE.id);
	if (
		!choices.every((choice) => known.includes(choice)) ||
		new Set(choices).size !== choices.length ||
		picksOther !== (other !== "")
	) {
		throw new InvalidFeedbackReport("bad-answers");
	}
	const reason = (input.reason as string).trim();
	if (FEEDBACK_QUESTIONS[kind].reasonQuestion === null && reason !== "") {
		throw new InvalidFeedbackReport("bad-answers");
	}
	const detail = (input.detail as string).trim();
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
	if (!Array.isArray(input) || input.length > MAX_CAPTURES) {
		throw new InvalidFeedbackReport("bad-captures");
	}
	return input.map((capture) => {
		const note = isRecord(capture) ? capture.note : null;
		if (typeof note !== "string" || note.length > MAX_CAPTURE_NOTE_LENGTH) {
			throw new InvalidFeedbackReport("bad-captures");
		}
		return { note: note.trim() };
	});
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
