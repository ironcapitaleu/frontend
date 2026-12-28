import userEvent from "@testing-library/user-event";
import { describe, expect, it, onTestFinished, vi } from "vitest";

import type { CaptchaWidget } from "../../lib/captcha/captcha";
import { alwaysBlockingCaptcha } from "../../test/fixtures/captcha/always-blocking";
import { alwaysPassingCaptcha } from "../../test/fixtures/captcha/always-passing";
import { fireEvent, render, screen } from "../../test/render";
import ContactPage from "./ContactPage";

/** Shows a text, so a test can tell whether the form renders its captcha. */
const VisibleCaptcha: CaptchaWidget = () => <span>captcha</span>;

/** Delivers every message. */
const deliver = async (): Promise<void> => {};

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
		render(
			<ContactPage captcha={alwaysBlockingCaptcha} sendMessage={deliver} />,
		);

		const expectedResult = "Get in touch";

		const result = screen.getByRole("heading", {
			name: /get in touch/i,
		}).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should disable every control when no action delivers a message", () => {
		render(<ContactPage captcha={alwaysPassingCaptcha} />);
		const controls = [
			screen.getByLabelText("Full Name"),
			screen.getByLabelText("Email"),
			screen.getByRole("combobox"),
			screen.getByLabelText("Message"),
			screen.getByLabelText(/i have read and accept/i),
			submitButton(),
		];

		const expectedResult = controls.map(() => true);

		const result = controls.map((control) => control.matches(":disabled"));

		expect(result).toEqual(expectedResult);
	});

	it("should render no captcha when no action delivers a message", () => {
		render(<ContactPage captcha={VisibleCaptcha} />);

		const expectedResult = null;

		const result = screen.queryByText("captcha");

		expect(result).toBe(expectedResult);
	});

	it("should say that it takes no messages when no action delivers a message", () => {
		render(<ContactPage captcha={alwaysPassingCaptcha} />);

		const expectedResult =
			"Arkadic is in development. We do not take messages here yet.";

		const result = screen.getByText(/do not take messages/i).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should keep the submit button disabled when the captcha has not passed", () => {
		render(
			<ContactPage captcha={alwaysBlockingCaptcha} sendMessage={deliver} />,
		);

		const expectedResult = true;

		const result = submitButton().hasAttribute("disabled");

		expect(result).toBe(expectedResult);
	});

	it("should enable the submit button when the captcha has passed", () => {
		render(
			<ContactPage captcha={alwaysPassingCaptcha} sendMessage={deliver} />,
		);

		const expectedResult = false;

		const result = submitButton().hasAttribute("disabled");

		expect(result).toBe(expectedResult);
	});

	it("should leave no timer when it goes away right after two invalid submits", () => {
		const { unmount } = render(
			<ContactPage captcha={alwaysPassingCaptcha} sendMessage={deliver} />,
		);
		vi.useFakeTimers();
		onTestFinished(() => {
			vi.useRealTimers();
		});
		fireEvent.click(submitButton());
		fireEvent.click(submitButton());

		const expectedResult = 0;

		unmount();
		const result = vi.getTimerCount();

		expect(result).toBe(expectedResult);
	});

	it("should show the error of every field when an empty form is submitted", async () => {
		const user = userEvent.setup({ delay: null });
		render(
			<ContactPage captcha={alwaysPassingCaptcha} sendMessage={deliver} />,
		);

		const expectedResult = [
			"Please enter your full name.",
			"Please enter your email.",
			"Please select a subject.",
			"Please enter a message.",
			"Please accept the Privacy Policy to continue.",
		];

		await user.click(submitButton());
		const result = await Promise.all(
			expectedResult.map(
				async (text) => (await screen.findByText(text)).textContent,
			),
		);

		expect(result).toEqual(expectedResult);
	});

	it("should open the success dialog when a valid form is submitted", async () => {
		const user = userEvent.setup({ delay: null });
		render(
			<ContactPage captcha={alwaysPassingCaptcha} sendMessage={deliver} />,
		);

		const expectedResult = "Message sent";

		await fillValidForm(user);
		await user.click(submitButton());
		const result = (await screen.findByText("Message sent")).textContent;

		expect(result).toBe(expectedResult);
	});

	it("should enable the submit button again when the success dialog is closed", async () => {
		const user = userEvent.setup({ delay: null });
		render(
			<ContactPage captcha={alwaysPassingCaptcha} sendMessage={deliver} />,
		);

		const expectedResult = false;

		await fillValidForm(user);
		await user.click(submitButton());
		await user.click(await screen.findByRole("button", { name: "Close" }));
		const result = submitButton().disabled;

		expect(result).toBe(expectedResult);
	});

	it("should point the privacy-policy link at the privacy page", () => {
		render(
			<ContactPage captcha={alwaysBlockingCaptcha} sendMessage={deliver} />,
		);

		const expectedResult = "/privacy";

		const result = screen
			.getByRole("link", { name: /privacy policy/i })
			.getAttribute("href");

		expect(result).toBe(expectedResult);
	});

	it("should surface an error when the submit action fails", async () => {
		const user = userEvent.setup({ delay: null });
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
