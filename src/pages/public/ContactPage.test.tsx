import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { alwaysBlockingCaptcha } from "../../test/fixtures/captcha/always-blocking";
import { alwaysPassingCaptcha } from "../../test/fixtures/captcha/always-passing";
import { render, screen } from "../../test/render";
import ContactPage from "./ContactPage";

/** Selects a subject from the Radix combobox. */
async function selectSubject(
	user: ReturnType<typeof userEvent.setup>,
	name = "General",
) {
	await user.click(screen.getByRole("combobox"));
	await user.click(await screen.findByRole("option", { name }));
}

/** Puts `text` into the field labelled `label`, the way a paste does. */
async function pasteInto(
	user: ReturnType<typeof userEvent.setup>,
	label: string,
	text: string,
) {
	await user.click(screen.getByLabelText(label));
	await user.paste(text);
}

/** Fills name, email, message, and subject — but not the privacy-consent box. */
async function fillFormWithoutConsent(
	user: ReturnType<typeof userEvent.setup>,
) {
	await pasteInto(user, "Full Name", "Ada Lovelace");
	await pasteInto(user, "Email", "ada@example.com");
	await pasteInto(
		user,
		"Message",
		"I would like to learn more about your tools.",
	);
	await selectSubject(user);
}

/** Fills every field with valid input, leaving the form ready to submit. */
async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
	await fillFormWithoutConsent(user);
	await user.click(screen.getByLabelText(/i have read and accept/i));
}

/** The Send button, found by its accessible name. */
function submitButton(): HTMLButtonElement {
	return screen.getByRole("button", {
		name: /send message/i,
	}) as HTMLButtonElement;
}

describe("ContactPage", () => {
	it("should show the get-in-touch heading when the page is opened", () => {
		render(<ContactPage captcha={alwaysBlockingCaptcha} />);

		const expectedResult = "Get in touch";

		const result = screen.getByRole("heading", {
			name: /get in touch/i,
		}).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should keep the submit button disabled when the captcha has not passed", () => {
		render(<ContactPage captcha={alwaysBlockingCaptcha} />);

		const expectedResult = true;

		const result = submitButton().hasAttribute("disabled");

		expect(result).toBe(expectedResult);
	});

	it("should enable the submit button when the captcha has passed", () => {
		render(<ContactPage captcha={alwaysPassingCaptcha} />);

		const expectedResult = false;

		const result = submitButton().hasAttribute("disabled");

		expect(result).toBe(expectedResult);
	});

	it("should show a full-name error when submitting with an empty full name", async () => {
		const user = userEvent.setup();
		render(<ContactPage captcha={alwaysPassingCaptcha} />);

		const expectedResult = "Please enter your full name.";

		await user.click(submitButton());
		const result = (await screen.findByText("Please enter your full name."))
			.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show an email error when submitting with an empty email", async () => {
		const user = userEvent.setup();
		render(<ContactPage captcha={alwaysPassingCaptcha} />);

		const expectedResult = "Please enter your email.";

		await user.click(submitButton());
		const result = (await screen.findByText("Please enter your email."))
			.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show a format error when the email is not a valid address", async () => {
		const user = userEvent.setup();
		render(<ContactPage captcha={alwaysPassingCaptcha} />);

		const expectedResult = "Please enter a valid email address.";

		await user.type(screen.getByLabelText("Email"), "not-an-email");
		await user.click(submitButton());
		const result = (
			await screen.findByText("Please enter a valid email address.")
		).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show a subject error when no subject is selected", async () => {
		const user = userEvent.setup();
		render(<ContactPage captcha={alwaysPassingCaptcha} />);

		const expectedResult = "Please select a subject.";

		await user.click(submitButton());
		const result = (await screen.findByText("Please select a subject."))
			.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show a message error when the message is empty", async () => {
		const user = userEvent.setup();
		render(<ContactPage captcha={alwaysPassingCaptcha} />);

		const expectedResult = "Please enter a message.";

		await user.click(submitButton());
		const result = (await screen.findByText("Please enter a message."))
			.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should show a length error when the message is shorter than ten characters", async () => {
		const user = userEvent.setup();
		render(<ContactPage captcha={alwaysPassingCaptcha} />);

		const expectedResult = "Message must be at least 10 characters.";

		await user.type(screen.getByLabelText("Message"), "too short");
		await user.click(submitButton());
		const result = (
			await screen.findByText("Message must be at least 10 characters.")
		).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should require privacy consent when the box is left unchecked", async () => {
		const user = userEvent.setup();
		render(<ContactPage captcha={alwaysPassingCaptcha} />);

		const expectedResult = "Please accept the Privacy Policy to continue.";

		await fillFormWithoutConsent(user);
		await user.click(submitButton());
		const result = (
			await screen.findByText("Please accept the Privacy Policy to continue.")
		).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should open the success dialog when a valid form is submitted", async () => {
		const user = userEvent.setup();
		render(
			<ContactPage
				captcha={alwaysPassingCaptcha}
				sendMessage={async () => {}}
			/>,
		);

		const expectedResult = "Message sent";

		await fillValidForm(user);
		await user.click(submitButton());
		const result = (await screen.findByText("Message sent")).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should enable the submit button again when the success dialog is closed", async () => {
		const user = userEvent.setup();
		render(
			<ContactPage
				captcha={alwaysPassingCaptcha}
				sendMessage={async () => {}}
			/>,
		);

		const expectedResult = false;

		await fillValidForm(user);
		await user.click(submitButton());
		await user.click(await screen.findByRole("button", { name: "Close" }));
		const result = submitButton().disabled;

		expect(result).toBe(expectedResult);
	});

	it("should point the privacy-policy link at the privacy page", () => {
		render(<ContactPage captcha={alwaysBlockingCaptcha} />);

		const expectedResult = "/privacy";

		const result = screen
			.getByRole("link", { name: /privacy policy/i })
			.getAttribute("href");

		expect(result).toBe(expectedResult);
	});

	it("should surface an error when the submit action fails", async () => {
		const user = userEvent.setup();
		render(
			<ContactPage
				captcha={alwaysPassingCaptcha}
				sendMessage={async () => {
					throw new Error("delivery failed");
				}}
			/>,
		);

		const expectedResult = "We couldn't send your message. Please try again.";

		await fillValidForm(user);
		await user.click(submitButton());
		const result = (await screen.findByRole("alert")).textContent;

		expect(result).toBe(expectedResult);
	});
});
