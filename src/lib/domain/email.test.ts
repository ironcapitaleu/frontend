import { describe, expect, it } from "vitest";

import { Email, type InvalidEmailReason, InvalidEmail } from "./email";

/** Captures the rejection reason of a parse attempt, or "accepted" if it succeeds. */
function reasonOf(raw: string): InvalidEmailReason | "accepted" {
	try {
		Email.parse(raw);
		return "accepted";
	} catch (error) {
		return (error as InvalidEmail).reason;
	}
}

describe("Email", () => {
	it("should expose the normalised value when the input is valid", () => {
		const expectedResult = "investor@arkadic.test";

		const result = Email.parse("  Investor@Arkadic.test  ").value;

		expect(result).toBe(expectedResult);
	});

	it("should expose the local part when constructed", () => {
		const expectedResult = "investor";

		const result = Email.parse("investor@arkadic.test").localPart;

		expect(result).toBe(expectedResult);
	});

	it("should expose the domain when constructed", () => {
		const expectedResult = "arkadic.test";

		const result = Email.parse("investor@arkadic.test").domain;

		expect(result).toBe(expectedResult);
	});

	it("should treat two emails with the same address as equal", () => {
		const expectedResult = true;

		const result = Email.parse("investor@arkadic.test").equals(
			Email.parse("INVESTOR@arkadic.test"),
		);

		expect(result).toBe(expectedResult);
	});

	it("should treat two emails with different addresses as unequal", () => {
		const expectedResult = false;

		const result = Email.parse("investor@arkadic.test").equals(
			Email.parse("analyst@arkadic.test"),
		);

		expect(result).toBe(expectedResult);
	});

	it("should serialise to the plain string when JSON-stringified", () => {
		const expectedResult = '"investor@arkadic.test"';

		const result = JSON.stringify(Email.parse("investor@arkadic.test"));

		expect(result).toBe(expectedResult);
	});

	it("should render as the plain string in a template literal", () => {
		const expectedResult = "investor@arkadic.test";

		const result = `${Email.parse("investor@arkadic.test")}`;

		expect(result).toBe(expectedResult);
	});

	it("should format InvalidEmail in the bracketed display format", () => {
		const expectedResult =
			"[InvalidEmail] Not a valid email address, Reason: 'missing-at', Input: 'not-an-email'";

		const result = new InvalidEmail("missing-at", "not-an-email").message;

		expect(result).toBe(expectedResult);
	});
});

// Table-driven pass/fail cases. Add a row here to check a new address; each row
// runs as its own single-assertion test.
describe("Email validity", () => {
	const cases: ReadonlyArray<{ input: string; valid: boolean }> = [
		// Accepted
		{ input: "investor@arkadic.test", valid: true },
		{ input: "  Investor@Arkadic.test  ", valid: true },
		{ input: "a@b.co", valid: true },
		// Plus-addressing aliases
		{ input: "some-user+alias@gmail.com", valid: true },
		{ input: "investor+monthly-report@arkadic.test", valid: true },
		// Subdomains (and both together)
		{ input: "analyst@research.arkadic.test", valid: true },
		{ input: "first.last+tag@sub.domain.co.uk", valid: true },
		// Top-level domains in another script, and their ASCII form
		{ input: "ivan@пример.рф", valid: true },
		{ input: "ivan@example.xn--p1ai", valid: true },
		{ input: "ravi@example.भारत", valid: true },
		// Rejected
		{ input: "   ", valid: false },
		{ input: "investor.arkadic.test", valid: false },
		{ input: "investor@arkadic", valid: false },
		{ input: "@arkadic.test", valid: false },
		{ input: "investor@corp@arkadic.test", valid: false },
		{ input: "in vestor@arkadic.test", valid: false },
		{ input: "investor@arkadic.test.", valid: false },
	];

	it.each(cases)(
		"should report valid=$valid when the input is '$input'",
		({ input, valid }) => {
			const expectedResult = valid;

			const result = Email.tryParse(input) !== null;

			expect(result).toBe(expectedResult);
		},
	);
});

// Table-driven rejection reasons: which invariant each malformed address trips.
describe("Email rejection reasons", () => {
	const cases: ReadonlyArray<{ input: string; reason: InvalidEmailReason }> = [
		{ input: "   ", reason: "empty" },
		{ input: "in vestor@arkadic.test", reason: "contains-whitespace" },
		{ input: "investor.arkadic.test", reason: "missing-at" },
		{ input: "investor@corp@arkadic.test", reason: "multiple-at" },
		{ input: "@arkadic.test", reason: "empty-local-part" },
		{ input: ".investor@arkadic.test", reason: "invalid-local-part" },
		{ input: "investor.@arkadic.test", reason: "invalid-local-part" },
		{ input: "investor@arkadic", reason: "invalid-domain" },
		{ input: "investor@arkadic.t", reason: "invalid-domain" },
	];

	it.each(cases)(
		"should reject '$input' with reason $reason",
		({ input, reason }) => {
			const expectedResult = reason;

			const result = reasonOf(input);

			expect(result).toBe(expectedResult);
		},
	);
});

describe("Email.tryParse", () => {
	it("should return the normalised email when the input is valid", () => {
		const expectedResult = "ada@example.com";

		const result = Email.tryParse(" Ada@Example.com ")?.value;

		expect(result).toBe(expectedResult);
	});

	it("should return null when the input is not a valid email", () => {
		const expectedResult = null;

		const result = Email.tryParse("not-an-email");

		expect(result).toBe(expectedResult);
	});
});
