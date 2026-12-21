/** What a report is about. The panel offers one choice per kind. */
export type FeedbackKind = "looks-wrong" | "broke" | "idea";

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
	readonly kind: FeedbackKind;
	readonly note: string;
	readonly captures: readonly FeedbackCapture[];
	/** The facts the panel shows under "Also sent", such as the theme and the URL. */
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

/** The most characters of the note of a report. */
export const MAX_NOTE_LENGTH = 2000;
/** The most captures of one report. */
export const MAX_CAPTURES = 6;
/** The most characters of the note of one capture. */
export const MAX_CAPTURE_NOTE_LENGTH = 500;
/** The most entries of the context, and the most lines of each log list. */
export const MAX_ENTRIES = 40;
/** The most characters of one context value or one log line. */
export const MAX_ENTRY_LENGTH = 500;

const KINDS: readonly FeedbackKind[] = ["looks-wrong", "broke", "idea"];

/** The rule that a report breaks. One variant per rule of {@link parseFeedbackReport}. */
export type InvalidFeedbackReportReason =
	| "not-an-object"
	| "unknown-kind"
	| "empty-note"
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
 * the report with the spaces at the ends of its notes removed.
 *
 * @param input - The value that `JSON.parse` returned.
 * @throws {InvalidFeedbackReport} When the input breaks a rule.
 */
export function parseFeedbackReport(input: unknown): FeedbackReport {
	if (!isRecord(input)) {
		throw new InvalidFeedbackReport("not-an-object");
	}
	if (!KINDS.includes(input.kind as FeedbackKind)) {
		throw new InvalidFeedbackReport("unknown-kind");
	}
	const note = typeof input.note === "string" ? input.note.trim() : "";
	if (note === "") {
		throw new InvalidFeedbackReport("empty-note");
	}
	if (note.length > MAX_NOTE_LENGTH) {
		throw new InvalidFeedbackReport("note-too-long");
	}
	if (typeof input.humanToken !== "string" || input.humanToken === "") {
		throw new InvalidFeedbackReport("missing-human-token");
	}
	return {
		kind: input.kind as FeedbackKind,
		note,
		captures: parseCaptures(input.captures),
		context: parseContext(input.context),
		consoleErrors: parseLog(input.consoleErrors),
		failedRequests: parseLog(input.failedRequests),
		humanToken: input.humanToken,
	};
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
