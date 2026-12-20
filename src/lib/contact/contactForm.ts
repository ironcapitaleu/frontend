/** What the visitor has typed into the contact form. */
export interface ContactFormValues {
	readonly fullName: string;
	readonly email: string;
	readonly subject: string;
	readonly message: string;
	readonly privacyConsent: boolean;
}

/** A field of the contact form. */
export type ContactField = keyof ContactFormValues;

/** The error of each field that fails its rule. A field without an error is absent. */
export type ContactFormErrors = Partial<Record<ContactField, string>>;

/** The contact form before the visitor types anything. */
export const EMPTY_CONTACT_FORM: ContactFormValues = {
	fullName: "",
	email: "",
	subject: "",
	message: "",
	privacyConsent: false,
};

/** The fewest characters a message holds, not counting the spaces at its ends. */
export const MIN_MESSAGE_LENGTH = 10;

const FIELDS: readonly ContactField[] = [
	"fullName",
	"email",
	"subject",
	"message",
	"privacyConsent",
];

const EMPTY_MESSAGES: Record<ContactField, string> = {
	fullName: "Please enter your full name.",
	email: "Please enter your email.",
	subject: "Please select a subject.",
	message: "Please enter a message.",
	privacyConsent: "Please accept the Privacy Policy to continue.",
};

/**
 * The address shape the contact form accepts: no spaces, one `@`, a local
 * part that neither starts nor ends with a dot, and a top-level domain of two
 * or more letters.
 */
const EMAIL_PATTERN = /^[^\s@.]([^\s@]*[^\s@.])?@[^\s@]+\.[a-zA-Z]{2,}$/;

/**
 * The error of one field, or `null` when the field passes. A blank field gets
 * its empty message. A filled email needs the address shape, and a filled
 * message needs {@link MIN_MESSAGE_LENGTH} characters.
 */
export function contactFieldError(
	field: ContactField,
	values: ContactFormValues,
): string | null {
	if (field === "privacyConsent") {
		return values.privacyConsent ? null : EMPTY_MESSAGES.privacyConsent;
	}
	const value = values[field].trim();
	if (value === "") {
		return EMPTY_MESSAGES[field];
	}
	if (field === "email" && !EMAIL_PATTERN.test(values.email)) {
		return "Please enter a valid email address.";
	}
	if (field === "message" && value.length < MIN_MESSAGE_LENGTH) {
		return `Message must be at least ${MIN_MESSAGE_LENGTH} characters.`;
	}
	return null;
}

/** The errors of every field that fails its rule. An empty object means the form can be sent. */
export function contactFormErrors(
	values: ContactFormValues,
): ContactFormErrors {
	const errors: ContactFormErrors = {};
	for (const field of FIELDS) {
		const error = contactFieldError(field, values);
		if (error !== null) {
			errors[field] = error;
		}
	}
	return errors;
}
