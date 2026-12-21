import type { FeedbackKind, FeedbackReport } from "../report";
import type {
	FeedbackEnvironment,
	FeedbackIssue,
	IssueScreenshot,
} from "./ports";

const KIND_TITLES: Record<FeedbackKind, string> = {
	"looks-wrong": "Something looks wrong",
	broke: "Something broke",
	idea: "An idea",
};

/** The most characters of the note that the title of an issue repeats. */
export const TITLE_NOTE_LENGTH = 60;

/**
 * Turns a checked report into the issue that the tracker files: a title with the environment and
 * the kind, and a Markdown body with the note, the captures, the context and the logs.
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
	return {
		title: `[${environment}] ${KIND_TITLES[report.kind]}: ${shorten(report.note)}`,
		body: [
			`**Environment:** ${environment}`,
			`**Kind:** ${KIND_TITLES[report.kind]}`,
			"",
			quote(report.note),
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
