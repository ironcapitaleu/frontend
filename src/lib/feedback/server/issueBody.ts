import { markTitle } from "../marks";
import {
	FEEDBACK_QUESTIONS,
	type FeedbackKind,
	MARK_QUESTION,
	OTHER_CHOICE,
} from "../questionnaire";
import type { FeedbackAnswer, FeedbackMark, FeedbackReport } from "../report";
import type {
	FeedbackEnvironment,
	FeedbackIssue,
	IssuePriority,
	IssueScreenshot,
} from "./ports";

/** The most characters of the summary that the title of an issue repeats. */
export const TITLE_NOTE_LENGTH = 60;

/**
 * The priority a report of each kind starts with, in the scale of Linear: 2 is high, 3 is medium,
 * and 0 is none. Triage changes it.
 */
const KIND_PRIORITY: Readonly<Record<FeedbackKind, IssuePriority>> = {
	broke: 2,
	"looks-wrong": 3,
	idea: 0,
};

/**
 * The steps of triage, for the routine or the person who takes the report. The visitor picks the
 * kinds, so triage checks them before it acts on the labels.
 */
const TRIAGE_STEPS = [
	"- [ ] Reproduce it on the page that Agent notes names",
	"- [ ] Check the kinds. Correct a wrong `feedback:` label, and add a missing one",
	"- [ ] Classify it: bug, data, improvement, or won't do",
	"- [ ] Set the priority",
	"- [ ] Write a recommendation in a comment. A change that needs judgment goes to a person",
];

/**
 * Turns a checked report into the issue that the tracker files, laid out like a ticket template.
 * The title names the kinds and a summary. The body opens with what the visitor wrote in the
 * panel: one table per kind with answers, and the note with its kind. One section per mark and
 * the other screenshots follow. A triage checklist and the folded agent notes end the body. The
 * notes hold the environment, the facts of the page, the selectors of the marks, and the logs.
 * The kinds are those of the note, of the answers and of the marks. A report where the visitor
 * picked no kind has none.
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
	const kinds = reportKinds(report);
	const titles = kinds.map((kind) => FEEDBACK_QUESTIONS[kind].title).join(", ");
	return {
		title: `[FEEDBACK] ${titles === "" ? "" : `${titles}: `}${shorten(summary(report))}`,
		body: [
			...reportSection(report),
			...markSection(report.marks),
			...screenshotSection(report),
			"",
			"## Triage",
			"",
			...TRIAGE_STEPS,
			"",
			"+++ Agent notes",
			"",
			`**Environment:** ${environment}`,
			"",
			"| Field | Value |",
			"| ----- | ----- |",
			...Object.entries(report.context).map(
				([field, value]) => `| ${cell(field)} | ${cell(value)} |`,
			),
			...markSelectors(report.marks),
			...logSection("Console errors", report.consoleErrors),
			...logSection("Failed requests", report.failedRequests),
			"",
			"+++",
		]
			// Each section opens with a blank line, and the body starts at the first heading.
			.join("\n")
			.trimStart(),
		environment,
		kinds,
		priority: issuePriority(kinds),
		screenshots,
	};
}

/** The kinds of the note, of the answers and of the marks, or none when the visitor picked none. */
function reportKinds(report: FeedbackReport): FeedbackKind[] {
	const kinds = new Set([
		...(report.kind === null ? [] : [report.kind]),
		...report.answers.map((answer) => answer.kind),
		...report.marks.flatMap((mark) => (mark.kind === null ? [] : [mark.kind])),
	]);
	return [...kinds];
}

/**
 * What the visitor wrote in the panel: one table per kind with answers, and then the note with its
 * kind. A report with only marks has no such section.
 */
function reportSection(report: FeedbackReport): string[] {
	if (report.answers.length === 0 && report.note === "") {
		return [];
	}
	return [
		"",
		"## Report",
		...report.answers.flatMap(answerSection),
		...(report.note === ""
			? []
			: [
					...(report.answers.length + report.marks.length === 0
						? []
						: ["", "### Anything else"]),
					"",
					...(report.kind === null
						? []
						: [`**Kind:** ${FEEDBACK_QUESTIONS[report.kind].title}`, ""]),
					quote(report.note),
				]),
	];
}

/**
 * The table of one kind, without the questions the visitor left empty. A table cell holds one line
 * only, so an answer with a line break follows the table as a quote. The answers after it do too,
 * which keeps the order of the questions.
 */
function answerSection(answer: FeedbackAnswer): string[] {
	const { title, choiceQuestion, detailQuestion, reasonQuestion } =
		FEEDBACK_QUESTIONS[answer.kind];
	const picked = answer.choices
		.map((choice) => choiceLabel(answer, choice))
		.join(" · ")
		.replaceAll("\n", " ");
	const answered = [
		{ question: choiceQuestion, text: picked },
		{ question: detailQuestion, text: answer.detail },
		{ question: reasonQuestion ?? "", text: answer.reason },
	].filter(({ text }) => text !== "");
	const firstLong = answered.findIndex(({ text }) => text.includes("\n"));
	const rowCount = firstLong === -1 ? answered.length : firstLong;
	const inTable = answered.slice(0, rowCount);
	const belowTable = answered.slice(rowCount);
	return [
		"",
		`### ${title}`,
		...(inTable.length === 0
			? []
			: [
					"",
					"| Question | Answer |",
					"| -------- | ------ |",
					...inTable.map(
						({ question, text }) => `| **${question}** | ${cell(text)} |`,
					),
				]),
		...belowTable.flatMap(({ question, text }) => [
			"",
			`**${question}**`,
			"",
			quote(text),
		]),
	];
}

function markSection(marks: readonly FeedbackMark[]): string[] {
	if (marks.length === 0) {
		return [];
	}
	return [
		"",
		"## Marks",
		...marks.flatMap((mark, index) => [
			"",
			// The value stands under "Marked" as code, because `inert` keeps its line breaks and links.
			`### ${index + 1}. ${inert(markTitle({ ...mark, value: "" }, index + 1))}`,
			"",
			...(mark.kind === null
				? []
				: [`**Kind:** ${FEEDBACK_QUESTIONS[mark.kind].title}`, ""]),
			`**Page:** ${inert(mark.page)}`,
			"",
			// The title holds the name of the visitor, so the words of the page follow it.
			...(mark.name === "" || mark.label === ""
				? []
				: [`**Place on the page:** ${inert(mark.label)}`, ""]),
			`**Seen:** ${inert(mark.seen)}`,
			"",
			`**Marked:** ${mark.value === "" ? "a part of the page" : code(mark.value)}`,
			"",
			`**${MARK_QUESTION}**`,
			"",
			quote(mark.note),
			...(mark.capture === null ? [] : ["", `{{screenshot-${mark.capture}}}`]),
		]),
	];
}

function markSelectors(marks: readonly FeedbackMark[]): string[] {
	if (marks.length === 0) {
		return [];
	}
	return [
		"",
		"### Mark selectors",
		"",
		"| Mark | Page | Selector |",
		"| ---- | ---- | -------- |",
		...marks.map(
			(mark, index) =>
				`| ${index + 1} | ${cell(mark.page)} | ${cell(mark.selector)} |`,
		),
	];
}

/** The highest starting priority of the kinds, or none when no kind has one. */
function issuePriority(kinds: readonly FeedbackKind[]): IssuePriority {
	return kinds
		.map((kind) => KIND_PRIORITY[kind])
		.filter((priority): priority is Exclude<IssuePriority, 0> => priority !== 0)
		.reduce<IssuePriority>(
			(highest, priority) =>
				highest === 0 || priority < highest ? priority : highest,
			0,
		);
}

function screenshotSection(report: FeedbackReport): string[] {
	const markCaptures = new Set(report.marks.map((mark) => mark.capture));
	const own = report.captures
		.map((capture, index) => ({ capture, index }))
		.filter(({ index }) => !markCaptures.has(index));
	if (own.length === 0) {
		return [];
	}
	return [
		"",
		"## Screenshots",
		...own.flatMap(({ capture, index }) => [
			"",
			capture.note === ""
				? `**Screenshot ${index + 1}**`
				: `**Screenshot ${index + 1}:** ${inert(capture.note).replaceAll("\n", " ")}`,
			"",
			`{{screenshot-${index}}}`,
		]),
	];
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
		...report.marks.map((mark) => mark.note),
	].find((text) => text !== "");
	if (written !== undefined) {
		return written;
	}
	// A checked report has an answer, and an answer with no written text has a choice.
	const [first] = report.answers;
	return first === undefined ? "" : choiceLabel(first, first.choices[0] ?? "");
}

/** The label of a choice as plain text. "Other" carries the text of the visitor. */
function choiceLabel(answer: FeedbackAnswer, choice: string): string {
	const label =
		FEEDBACK_QUESTIONS[answer.kind].choices.find((known) => known.id === choice)
			?.label ?? choice;
	return choice === OTHER_CHOICE.id ? `${label}: ${answer.other}` : label;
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

/**
 * Text from the page as inline code, so the tracker makes no link of a word such as "INC.Data".
 * A backtick would close the code early, a line ending of any kind would end it, and two braces in
 * a row start a screenshot mark.
 */
function code(text: string): string {
	const safe = text
		.replaceAll("`", "'")
		.replaceAll(/\{(?=\{)/g, "{ ")
		.replaceAll(/\s+/g, " ");
	return `\`${safe}\``;
}

/** A table cell: a pipe or a line break of the value ends the cell. */
function cell(value: string): string {
	return inert(value)
		.replaceAll("|", "\\|")
		.replaceAll(/\r\n?|\n/g, " ");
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
