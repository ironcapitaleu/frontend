import { describe, expect, it } from "vitest";

import {
	draftAnswers,
	draftCaptures,
	draftProblems,
	EMPTY_DRAFT,
	type FeedbackDraft,
} from "./draft";

function draftWith(overrides: Partial<FeedbackDraft>): FeedbackDraft {
	return { ...EMPTY_DRAFT, ...overrides };
}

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
