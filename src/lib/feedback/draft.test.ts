import { describe, expect, it } from "vitest";

import {
	draftAnswers,
	draftCaptures,
	draftImages,
	draftMarks,
	draftProblems,
	EMPTY_DRAFT,
	type FeedbackDraft,
	isDraftStarted,
} from "./draft";
import { MAX_MARK_TEXT_LENGTH } from "./report";

function draftWith(overrides: Partial<FeedbackDraft>): FeedbackDraft {
	return { ...EMPTY_DRAFT, ...overrides };
}

const MARK = {
	id: "m1",
	page: "/companies/AAPL/financials",
	seen: "dark theme, 1280 × 800 window, 2026-12-21T22:45:00.000Z",
	value: "221.0",
	selector: "tbody > tr:nth-of-type(2) > td:nth-of-type(5)",
	label: "Cost of revenue, FY2025",
	name: "",
	kind: null,
	note: "The 10-K says 210.4.",
	image: null,
	area: null,
};

const ANSWERED = {
	choices: ["wrong-number"],
	other: "",
	detail: "",
	reason: "",
};

describe("draftProblems", () => {
	it("should ask for a kind when no kind is picked", () => {
		const expectedResult = { kinds: "Pick what this is about." };

		const result = draftProblems(draftWith({ kinds: [] }));

		expect(result).toEqual(expectedResult);
	});

	it("should ask for an answer when a picked kind has no choice and no written answer", () => {
		const expectedResult = { "looks-wrong": "Pick an answer or write one." };

		const result = draftProblems(EMPTY_DRAFT);

		expect(result).toEqual(expectedResult);
	});

	it("should ask for the text of Other when Other is picked without it", () => {
		const draft = draftWith({
			answers: {
				...EMPTY_DRAFT.answers,
				"looks-wrong": {
					choices: ["other"],
					other: " ",
					detail: "",
					reason: "",
				},
			},
		});

		const expectedResult = { "looks-wrong": "Describe the other answer." };

		const result = draftProblems(draft);

		expect(result).toEqual(expectedResult);
	});

	it("should find no problem when the draft has marks and no kind", () => {
		const expectedResult = {};

		const result = draftProblems(draftWith({ kinds: [], marks: [MARK] }));

		expect(result).toEqual(expectedResult);
	});

	it("should find no problem when the draft has marks and a picked kind is empty", () => {
		const expectedResult = {};

		const result = draftProblems(draftWith({ marks: [MARK] }));

		expect(result).toEqual(expectedResult);
	});

	it("should find no problem when each picked kind has a choice", () => {
		const draft = draftWith({
			answers: { ...EMPTY_DRAFT.answers, "looks-wrong": ANSWERED },
		});

		const expectedResult = {};

		const result = draftProblems(draft);

		expect(result).toEqual(expectedResult);
	});
});

describe("draftAnswers", () => {
	it("should answer the picked kinds in the order of the panel when the visitor picked them out of order", () => {
		const draft = draftWith({
			kinds: ["idea", "looks-wrong"],
			answers: { "looks-wrong": ANSWERED, broke: ANSWERED, idea: ANSWERED },
		});

		const expectedResult = ["looks-wrong", "idea"];

		const result = draftAnswers(draft).map((answer) => answer.kind);

		expect(result).toEqual(expectedResult);
	});

	it("should leave out the text of Other when the visitor took the choice back", () => {
		const draft = draftWith({
			answers: {
				...EMPTY_DRAFT.answers,
				"looks-wrong": {
					choices: ["wrong-number"],
					other: "Odd",
					detail: "",
					reason: "",
				},
			},
		});

		const expectedResult = "";

		const result = draftAnswers(draft)[0]?.other;

		expect(result).toBe(expectedResult);
	});
	it("should leave out a picked kind when the visitor filled in nothing", () => {
		const draft = draftWith({
			kinds: ["looks-wrong", "idea"],
			answers: { ...EMPTY_DRAFT.answers, idea: ANSWERED },
			marks: [MARK],
		});

		const expectedResult = ["idea"];

		const result = draftAnswers(draft).map((answer) => answer.kind);

		expect(result).toEqual(expectedResult);
	});
});

describe("draftMarks", () => {
	it("should send each mark without its ID, and with no capture", () => {
		const expectedResult = [
			{
				page: MARK.page,
				seen: MARK.seen,
				value: MARK.value,
				selector: MARK.selector,
				label: MARK.label,
				name: MARK.name,
				kind: MARK.kind,
				note: MARK.note,
				capture: null,
			},
		];

		const result = draftMarks(draftWith({ marks: [MARK] }));

		expect(result).toEqual(expectedResult);
	});

	it("should cut the label and the name of a mark when they are longer than the limit", () => {
		const long = "x".repeat(MAX_MARK_TEXT_LENGTH + 1);

		const expectedResult = [MAX_MARK_TEXT_LENGTH, MAX_MARK_TEXT_LENGTH];

		const result = draftMarks(
			draftWith({ marks: [{ ...MARK, label: long, name: long }] }),
		).flatMap((mark) => [mark.label.length, mark.name.length]);

		expect(result).toEqual(expectedResult);
	});
});

describe("draftMarks with screenshots", () => {
	it("should point each mark with an image at its place after the screenshots", () => {
		const image = new Blob([], { type: "image/webp" });
		const draft = draftWith({
			screenshots: [{ id: "s1", image, note: "" }],
			marks: [
				{ ...MARK, id: "a", image: null },
				{ ...MARK, id: "b", image },
			],
		});

		const expectedResult = [null, 1];

		const result = draftMarks(draft).map((mark) => mark.capture);

		expect(result).toEqual(expectedResult);
	});

	it("should add an empty capture for each mark with an image", () => {
		const image = new Blob([], { type: "image/webp" });
		const draft = draftWith({
			screenshots: [{ id: "s1", image, note: "The chart" }],
			marks: [{ ...MARK, image }],
		});

		const expectedResult = [{ note: "The chart" }, { note: "" }];

		const result = draftCaptures(draft);

		expect(result).toEqual(expectedResult);
	});

	it("should send the screenshots first and the images of the marks after them", () => {
		const shot = new Blob(["shot"], { type: "image/png" });
		const crop = new Blob(["crop"], { type: "image/webp" });
		const draft = draftWith({
			screenshots: [{ id: "s1", image: shot, note: "" }],
			marks: [{ ...MARK, image: crop }],
		});

		const expectedResult = [shot, crop];

		const result = draftImages(draft);

		expect(result).toEqual(expectedResult);
	});
});

describe("draftCaptures", () => {
	it("should send the note of each screenshot in the order of the panel", () => {
		const image = new Blob([], { type: "image/png" });

		const expectedResult = [{ note: "The red bar" }, { note: "" }];

		const result = draftCaptures(
			draftWith({
				screenshots: [
					{ id: "a", image, note: "The red bar" },
					{ id: "b", image, note: "" },
				],
			}),
		);

		expect(result).toEqual(expectedResult);
	});
});

describe("isDraftStarted", () => {
	it("should return false when the draft is the empty draft", () => {
		const draft = EMPTY_DRAFT;

		const expectedResult = false;

		const result = isDraftStarted(draft);

		expect(result).toBe(expectedResult);
	});

	it("should return true when the draft holds a mark", () => {
		const draft = draftWith({ marks: [MARK] });

		const expectedResult = true;

		const result = isDraftStarted(draft);

		expect(result).toBe(expectedResult);
	});

	it("should return true when a kind has an answer", () => {
		const draft = draftWith({
			answers: { ...EMPTY_DRAFT.answers, idea: ANSWERED },
		});

		const expectedResult = true;

		const result = isDraftStarted(draft);

		expect(result).toBe(expectedResult);
	});

	it("should return true when the visitor picked other kinds", () => {
		const draft = draftWith({ kinds: ["broke"] });

		const expectedResult = true;

		const result = isDraftStarted(draft);

		expect(result).toBe(expectedResult);
	});

	it("should return true when the draft holds a screenshot", () => {
		const draft = draftWith({
			screenshots: [{ id: "s1", image: new Blob(["png"]), note: "" }],
		});

		const expectedResult = true;

		const result = isDraftStarted(draft);

		expect(result).toBe(expectedResult);
	});

	it("should return false when the note holds only spaces", () => {
		const draft = draftWith({ note: "   " });

		const expectedResult = false;

		const result = isDraftStarted(draft);

		expect(result).toBe(expectedResult);
	});
});
