import { describe, expect, it } from "vitest";

import {
	draftCaptures,
	draftImages,
	draftKind,
	draftMarks,
	EMPTY_DRAFT,
	type FeedbackDraft,
	isDraftReady,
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

describe("draftKind", () => {
	it("should return no kind when the note is empty", () => {
		const draft = draftWith({ kind: "broke", note: " ", marks: [MARK] });

		const expectedResult = null;

		const result = draftKind(draft);

		expect(result).toBe(expectedResult);
	});

	it("should return the picked kind when the draft has a note", () => {
		const draft = draftWith({ kind: "broke", note: "The chart is empty." });

		const expectedResult = "broke";

		const result = draftKind(draft);

		expect(result).toBe(expectedResult);
	});
});

describe("isDraftReady", () => {
	it("should return false when the draft holds only a kind and a screenshot", () => {
		const draft = draftWith({
			kind: "broke",
			screenshots: [{ id: "s1", image: new Blob(["png"]), note: "" }],
		});

		const expectedResult = false;

		const result = isDraftReady(draft);

		expect(result).toBe(expectedResult);
	});

	it("should return false when the note holds only spaces", () => {
		const expectedResult = false;

		const result = isDraftReady(draftWith({ note: "  " }));

		expect(result).toBe(expectedResult);
	});

	it("should return true when the draft has a note", () => {
		const expectedResult = true;

		const result = isDraftReady(draftWith({ note: "The total is wrong." }));

		expect(result).toBe(expectedResult);
	});

	it("should return true when the draft has a mark and no note", () => {
		const expectedResult = true;

		const result = isDraftReady(draftWith({ marks: [MARK] }));

		expect(result).toBe(expectedResult);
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

	it("should return true when the visitor picked a kind", () => {
		const draft = draftWith({ kind: "broke" });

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
