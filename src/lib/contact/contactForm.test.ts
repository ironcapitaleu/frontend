import { describe, expect, it } from "vitest";

import {
	type ContactFormValues,
	contactFieldError,
	contactFormErrors,
	contactMessageFields,
	EMPTY_CONTACT_FORM,
	MIN_MESSAGE_LENGTH,
} from "./contactForm";

const VALID: ContactFormValues = {
	fullName: "Ada Lovelace",
	email: "ada@example.com",
	subject: "General",
	message: "A question about the screener.",
	privacyConsent: true,
};

describe("contactFieldError", () => {
	it.each([
		["fullName", "Please enter your full name."],
		["email", "Please enter your email."],
		["subject", "Please select a subject."],
		["message", "Please enter a message."],
		["privacyConsent", "Please accept the Privacy Policy to continue."],
	] as const)(
		"should return the empty message of %s when the field is empty",
		(field, message) => {
			const expectedResult = message;

			const result = contactFieldError(field, EMPTY_CONTACT_FORM);

			expect(result).toBe(expectedResult);
		},
	);

	it("should return the empty message when the full name holds only spaces", () => {
		const expectedResult = "Please enter your full name.";

		const result = contactFieldError("fullName", { ...VALID, fullName: "  " });

		expect(result).toBe(expectedResult);
	});

	it.each([
		"not-an-email",
		"ada@example",
		".ada@example.com",
		"ada.@example.com",
		"ada@example.c",
	])("should return the format error when the email is '%s'", (email) => {
		const expectedResult = "Please enter a valid email address.";

		const result = contactFieldError("email", { ...VALID, email });

		expect(result).toBe(expectedResult);
	});

	it("should return null when the email has spaces at its ends", () => {
		const expectedResult = null;

		const result = contactFieldError("email", {
			...VALID,
			email: " ada@example.com ",
		});

		expect(result).toBe(expectedResult);
	});

	it("should return the length error when the message is one character short", () => {
		const expectedResult = `Message must be at least ${MIN_MESSAGE_LENGTH} characters.`;

		const result = contactFieldError("message", {
			...VALID,
			message: ` ${"x".repeat(MIN_MESSAGE_LENGTH - 1)} `,
		});

		expect(result).toBe(expectedResult);
	});

	it("should return null when the message holds exactly the fewest characters", () => {
		const expectedResult = null;

		const result = contactFieldError("message", {
			...VALID,
			message: "x".repeat(MIN_MESSAGE_LENGTH),
		});

		expect(result).toBe(expectedResult);
	});
});

describe("contactFormErrors", () => {
	it("should return no errors when every field passes", () => {
		const expectedResult = {};

		const result = contactFormErrors(VALID);

		expect(result).toEqual(expectedResult);
	});

	it("should return only the error of the failing field when one field fails", () => {
		const expectedResult = {
			privacyConsent: "Please accept the Privacy Policy to continue.",
		};

		const result = contactFormErrors({ ...VALID, privacyConsent: false });

		expect(result).toEqual(expectedResult);
	});

	it("should return an error for every field when the form is empty", () => {
		const expectedResult = [
			"fullName",
			"email",
			"subject",
			"message",
			"privacyConsent",
		];

		const result = Object.keys(contactFormErrors(EMPTY_CONTACT_FORM));

		expect(result).toEqual(expectedResult);
	});
});

describe("contactMessageFields", () => {
	it("should trim the email when the visitor typed spaces at its ends", () => {
		const expectedResult = "ada@example.com";

		const result = contactMessageFields({
			...VALID,
			email: " ada@example.com ",
		}).email;

		expect(result).toBe(expectedResult);
	});
});
