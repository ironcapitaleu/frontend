import { FEEDBACK_QUESTIONS, OTHER_CHOICE } from "../questionnaire";
import type { FeedbackAnswer, FeedbackReport } from "../report";
import type {
	FeedbackEnvironment,
	FeedbackIssue,
	IssueScreenshot,
} from "./ports";

/** The most characters of the summary that the title of an issue repeats. */
export const TITLE_NOTE_LENGTH = 60;

/**
 * Turns a checked report into the issue that the tracker files: a title with the environment, the
 * kinds and a summary, and a Markdown body laid out like a ticket template. The body holds one
 * section per kind with its questions and answers, then the note, the captures, the context and
 * the logs.
 *
 * @param report - The checked report.
 * @param environment - The environment that received the report.
 * @param screenshots - The screenshots, in the order of `report.captures`.
 */
export function feedbackIssue(
	report: FeedbackReport,
	environment: FeedbackEnvironment,
	screenshots: readonly IssueScreenshot[],
): FeedbackIssue {
	const kinds = report.answers
		.map((answer) => FEEDBACK_QUESTIONS[answer.kind].title)
		.join(", ");
	return {
		title: `[${environment}] ${kinds}: ${shorten(summary(report))}`,
		body: [
			`**Environment:** ${environment}`,
			`**Kinds:** ${kinds}`,
			...report.answers.flatMap(answerSection),
			...(report.note === ""
				? []
				: ["", "### Anything else", "", quote(report.note)]),
			...report.captures.flatMap((capture, index) => [
				"",
				`### Capture ${index + 1}`,
				"",
				capture.note === "" ? "_No note._" : quote(capture.note),
				"",
				`{{screenshot-${index}}}`,
			]),
			"",
			"### Context",
			"",
			"| Field | Value |",
			"| ----- | ----- |",
			...Object.entries(report.context).map(
				([field, value]) => `| ${cell(field)} | ${cell(value)} |`,
			),
			...logSection("Console errors", report.consoleErrors),
			...logSection("Failed requests", report.failedRequests),
		].join("\n"),
		environment,
		screenshots,
	};
}

/** The first written text of the report, or the first picked choice when the visitor wrote none. */
function summary(report: FeedbackReport): string {
	const written = [
		...report.answers.flatMap((answer) => [
			answer.detail,
			answer.other,
			answer.reason,
		]),
		report.note,
	].find((text) => text !== "");
	if (written !== undefined) {
		return written;
	}
	// A checked report has an answer, and an answer with no written text has a choice.
	const [first] = report.answers;
	return first === undefined ? "" : choiceLabel(first, first.choices[0] ?? "");
}

function answerSection(answer: FeedbackAnswer): string[] {
	const questions = FEEDBACK_QUESTIONS[answer.kind];
	const picked = answer.choices.map(
		(choice) => `- ${choiceLabel(answer, choice)}`,
	);
	return [
		"",
		`### ${questions.title}`,
		"",
		`**${questions.choiceQuestion}**`,
		"",
		...(picked.length === 0 ? ["_No answer._"] : picked),
		"",
		`**${questions.detailQuestion}**`,
		"",
		answer.detail === "" ? "_No answer._" : quote(answer.detail),
		...(questions.reasonQuestion === null
			? []
			: [
					"",
					`**${questions.reasonQuestion}**`,
					"",
					answer.reason === "" ? "_No answer._" : quote(answer.reason),
				]),
	];
}

/** The label of a choice. "Other" carries the text of the visitor, on one line. */
function choiceLabel(answer: FeedbackAnswer, choice: string): string {
	const label =
		FEEDBACK_QUESTIONS[answer.kind].choices.find((known) => known.id === choice)
			?.label ?? choice;
	return choice === OTHER_CHOICE.id
		? `${label}: ${inert(answer.other).replaceAll("\n", " ")}`
		: label;
}

function shorten(note: string): string {
	const line = note.split("\n")[0] ?? "";
	return line.length > TITLE_NOTE_LENGTH
		? `${line.slice(0, TITLE_NOTE_LENGTH)}…`
		: line;
}

function quote(text: string): string {
	return inert(text)
		.split("\n")
		.map((line) => `> ${line}`)
		.join("\n");
}

/** A table cell: a pipe or a line break of the value ends the cell. */
function cell(value: string): string {
	return inert(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}

/**
 * Text from the visitor as plain text: a backslash before each character that starts a link, an
 * image, an HTML tag or a screenshot mark. Without it a note can show an image from any server to
 * the team, dress a link in false text, or take the place of a screenshot.
 */
function inert(text: string): string {
	return text.replaceAll(/[\\[\]<{]/g, (character) => `\\${character}`);
}

function logSection(title: string, lines: readonly string[]): string[] {
	if (lines.length === 0) {
		return [];
	}
	// A backtick in a line closes the code block early. Two braces in a row start a screenshot mark.
	const safeLines = lines.map((line) =>
		line.replaceAll("`", "'").replaceAll(/\{(?=\{)/g, "{ "),
	);
	return ["", `### ${title}`, "", "```", ...safeLines, "```"];
}
