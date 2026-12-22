/** What a report is about. A visitor picks one kind or more. */
export type FeedbackKind = "looks-wrong" | "broke" | "idea";

/** One answer a visitor can pick, such as "A number is wrong". */
export interface FeedbackChoice {
	readonly id: string;
	readonly label: string;
}

/** The guided questions of one kind: a pick of answers, then a written answer. */
export interface FeedbackQuestions {
	/** The name of the kind, such as "Something looks wrong". */
	readonly title: string;
	/** The name of the kind on the note of a mark, such as "Wrong data". */
	readonly shortTitle: string;
	/** The hint in the note of a mark of this kind. */
	readonly noteHint: string;
	/** The question the choices answer. */
	readonly choiceQuestion: string;
	/** The answers to pick from. The last is {@link OTHER_CHOICE}. */
	readonly choices: readonly FeedbackChoice[];
	/** The question the written answer answers. */
	readonly detailQuestion: string;
	/** The example under the written answer, which shows the detail that helps the team. */
	readonly detailHint: string;
	/** A second question that asks why, or `null` when the kind asks no second question. */
	readonly reasonQuestion: string | null;
	/** The example under the second question, or `null` with no second question. */
	readonly reasonHint: string | null;
}

/** The choice that asks the visitor to write the answer. */
export const OTHER_CHOICE: FeedbackChoice = { id: "other", label: "Other" };

/** Every kind, in the order the panel shows them. */
export const FEEDBACK_KINDS: readonly FeedbackKind[] = [
	"looks-wrong",
	"broke",
	"idea",
];

/** The question that the note of a mark answers. It fits a fault, an idea and praise. */
export const MARK_QUESTION = "What's on your mind here?";

/**
 * The questionnaire of the panel. The function names the choices in the issue from it, so the
 * panel and the issue use the same words.
 */
export const FEEDBACK_QUESTIONS: Readonly<
	Record<FeedbackKind, FeedbackQuestions>
> = {
	"looks-wrong": {
		title: "Something looks wrong",
		shortTitle: "Wrong data",
		noteHint: "What is wrong with it?",
		choiceQuestion: "What looks wrong?",
		choices: [
			{ id: "wrong-number", label: "A number is wrong" },
			{ id: "missing-data", label: "Data is missing" },
			{ id: "wrong-name", label: "A name or label is wrong" },
			{ id: "unclear-chart", label: "A chart is hard to read" },
			{ id: "broken-layout", label: "The layout is broken" },
			OTHER_CHOICE,
		],
		detailQuestion: "What did you expect to see?",
		detailHint:
			"For example: Apple's revenue for 2023 shows twice in the chart, and the annual report lists it once.",
		reasonQuestion: null,
		reasonHint: null,
	},
	broke: {
		title: "Something broke",
		shortTitle: "Bug",
		noteHint: "What does not work?",
		choiceQuestion: "What happened?",
		choices: [
			{ id: "no-load", label: "The page did not load" },
			{ id: "no-response", label: "A button or link did nothing" },
			{ id: "error-message", label: "An error message showed" },
			{ id: "slow", label: "The page froze or was slow" },
			OTHER_CHOICE,
		],
		detailQuestion: "What were you doing when it broke?",
		detailHint:
			"For example: I switched to Quarterly on the balance sheet, and the chart stayed empty.",
		reasonQuestion: null,
		reasonHint: null,
	},
	idea: {
		title: "An idea",
		shortTitle: "Idea",
		noteHint: "What is your idea?",
		choiceQuestion: "What is it about?",
		choices: [
			{ id: "new-data", label: "New data or a new metric" },
			{ id: "new-chart", label: "A new chart" },
			{ id: "better-layout", label: "A better layout" },
			{ id: "new-feature", label: "A new feature" },
			OTHER_CHOICE,
		],
		detailQuestion: "What would you like to see?",
		detailHint:
			"Describe it in detail. Name a chart, a site or a tool that does it well.",
		reasonQuestion: "Why would it help you?",
		reasonHint:
			"For example: I compare the margins of five companies every week.",
	},
};
