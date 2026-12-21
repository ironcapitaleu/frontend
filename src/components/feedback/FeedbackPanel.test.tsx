import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { alwaysBlockingCaptcha } from "../../test/fixtures/captcha/always-blocking";
import {
	alwaysPassingCaptcha,
	FAKE_CAPTCHA_TOKEN,
} from "../../test/fixtures/captcha/always-passing";
import { passingOnceCaptcha } from "../../test/fixtures/captcha/passing-once";
import {
	handRecordedToken,
	recordingCaptcha,
} from "../../test/fixtures/captcha/recording";
import {
	alwaysFailingSender,
	alwaysFilingSender,
	alwaysLimitedSender,
	type RecordingFeedbackSender,
} from "../../test/fixtures/feedback/feedback-sender";
import { act, render, screen } from "../../test/render";
import { Toaster, toast } from "../ui/sonner";
import { FeedbackPanel } from "./FeedbackPanel";

function renderPanel(
	sender: RecordingFeedbackSender,
	onOpenChange: (open: boolean) => void = () => {},
) {
	render(
		<>
			<FeedbackPanel
				open
				onOpenChange={onOpenChange}
				sender={sender}
				captcha={alwaysPassingCaptcha}
			/>
			<Toaster />
		</>,
	);
	return userEvent.setup();
}

async function sendNote(
	user: ReturnType<typeof userEvent.setup>,
	note: string,
) {
	await user.click(screen.getByLabelText("What did you expect to see?"));
	await user.paste(note);
	await user.click(screen.getByRole("button", { name: "Send report" }));
}

describe("FeedbackPanel", () => {
	afterEach(() => {
		act(() => toast.dismiss());
	});

	it("should send the answers of each picked kind when the visitor sends a report", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);

		const expectedResult = [
			{
				kind: "looks-wrong",
				choices: ["wrong-number"],
				other: "",
				detail: "",
				reason: "",
			},
			{
				kind: "broke",
				choices: [],
				other: "",
				detail: "The chart is empty.",
				reason: "",
			},
		];

		await user.click(screen.getByRole("button", { name: "A number is wrong" }));
		await user.click(screen.getByRole("button", { name: "Something broke" }));
		await user.click(
			screen.getByLabelText("What were you doing when it broke?"),
		);
		await user.paste("The chart is empty.");
		await user.click(screen.getByRole("button", { name: "Send report" }));
		const result = sender.sent[0]?.answers;

		expect(result).toEqual(expectedResult);
	});

	it("should send the text of Other when the visitor picks Other", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);

		const expectedResult = "The axis starts at 5";

		await user.click(
			screen.getAllByRole("button", { name: "Other" })[0] as HTMLElement,
		);
		await user.click(screen.getByLabelText("Other: What looks wrong?"));
		await user.paste("The axis starts at 5");
		await user.click(screen.getByRole("button", { name: "Send report" }));
		const result = sender.sent[0]?.answers[0]?.other;

		expect(result).toBe(expectedResult);
	});

	it("should send the page the visitor reports from when the visitor sends a report", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);

		const expectedResult = window.location.href;

		await sendNote(user, "The total is wrong.");
		const result = sender.sent[0]?.context.Page;

		expect(result).toEqual(expectedResult);
	});

	it("should send nothing when the picked kind has no answer", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);

		const expectedResult = 0;

		await user.click(screen.getByRole("button", { name: "Send report" }));
		const result = sender.sent.length;

		expect(result).toBe(expectedResult);
	});

	it("should ask for an answer when the picked kind has no answer", async () => {
		const user = renderPanel(alwaysFilingSender());

		const expectedResult = "Pick an answer or write one.";

		await user.click(screen.getByRole("button", { name: "Send report" }));
		const result = screen.getByText(expectedResult);

		expect(result).toBeInTheDocument();
	});

	it("should thank the visitor when the report is filed", async () => {
		const user = renderPanel(alwaysFilingSender());

		const expectedResult = "Thank you for your feedback.";

		await sendNote(user, "The total is wrong.");
		const result = await screen.findByText(expectedResult);

		expect(result).toBeInTheDocument();
	});

	it("should close the panel when the report is filed", async () => {
		const onOpenChange = vi.fn();
		const user = renderPanel(alwaysFilingSender(), onOpenChange);

		const expectedResult = false;

		await sendNote(user, "The total is wrong.");
		const result = onOpenChange.mock.lastCall?.[0];

		expect(result).toBe(expectedResult);
	});

	it("should keep the note when the report fails", async () => {
		const user = renderPanel(alwaysFailingSender());

		const expectedResult = "The total is wrong.";

		await sendNote(user, "The total is wrong.");
		const result = screen.getByLabelText("What did you expect to see?");

		expect(result).toHaveValue(expectedResult);
	});

	it("should ask the visitor to try again when the report fails", async () => {
		const user = renderPanel(alwaysFailingSender());

		const expectedResult = "Your report did not send. Try again.";

		await sendNote(user, "The total is wrong.");
		const result = await screen.findByText(expectedResult);

		expect(result).toBeInTheDocument();
	});

	it("should name the daily limit when the visitor sent too many reports", async () => {
		const user = renderPanel(alwaysLimitedSender());

		const expectedResult =
			"You've sent a lot of reports today. Try again tomorrow.";

		await sendNote(user, "The total is wrong.");
		const result = await screen.findByText(expectedResult);

		expect(result).toBeInTheDocument();
	});

	it("should keep the send button off when the bot check has not passed", () => {
		render(
			<FeedbackPanel
				open
				onOpenChange={() => {}}
				sender={alwaysFilingSender()}
				captcha={alwaysBlockingCaptcha}
			/>,
		);

		const result = screen.getByRole("button", { name: "Send report" });

		expect(result).toBeDisabled();
	});

	it("should keep the answers when the visitor closes and opens the panel again", async () => {
		const sender = alwaysFilingSender();
		const panel = (open: boolean) => (
			<FeedbackPanel
				open={open}
				onOpenChange={() => {}}
				sender={sender}
				captcha={alwaysPassingCaptcha}
			/>
		);
		const { rerender } = render(panel(true));
		const user = userEvent.setup();
		await user.click(screen.getByLabelText("What did you expect to see?"));
		await user.paste("Revenue once");

		const expectedResult = "Revenue once";

		rerender(panel(false));
		rerender(panel(true));
		const result = await screen.findByLabelText("What did you expect to see?");

		expect(result).toHaveValue(expectedResult);
	});

	it("should clear the answers when the report is filed", async () => {
		const sender = alwaysFilingSender();
		const panel = (open: boolean) => (
			<FeedbackPanel
				open={open}
				onOpenChange={() => {}}
				sender={sender}
				captcha={alwaysPassingCaptcha}
			/>
		);
		const { rerender } = render(panel(true));
		const user = userEvent.setup();
		await sendNote(user, "The total is wrong.");
		rerender(panel(false));
		rerender(panel(true));

		const expectedResult = "";

		const result = await screen.findByLabelText("What did you expect to see?");

		expect(result).toHaveValue(expectedResult);
	});

	it("should send the report when the visitor presses Ctrl+Enter", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);
		await user.click(screen.getByLabelText("What did you expect to see?"));
		await user.paste("The total is wrong.");

		const expectedResult = 1;

		await user.keyboard("{Control>}{Enter}{/Control}");
		const result = sender.sent.length;

		expect(result).toBe(expectedResult);
	});

	it("should keep the send button off when the panel opens again after the bot check unmounted", async () => {
		const panel = (open: boolean) => (
			<FeedbackPanel
				open={open}
				onOpenChange={() => {}}
				sender={alwaysFilingSender()}
				captcha={passingOnceCaptcha}
			/>
		);
		const { rerender } = render(panel(true));
		rerender(panel(false));
		rerender(panel(true));

		const result = await screen.findByRole("button", { name: "Send report" });

		expect(result).toBeDisabled();
	});

	it("should keep the send button off when a token arrives after the panel closed", async () => {
		const panel = (open: boolean) => (
			<FeedbackPanel
				open={open}
				onOpenChange={() => {}}
				sender={alwaysFilingSender()}
				captcha={recordingCaptcha}
			/>
		);
		const { rerender } = render(panel(true));
		rerender(panel(false));
		act(() => handRecordedToken(FAKE_CAPTCHA_TOKEN));
		rerender(panel(true));

		const result = await screen.findByRole("button", { name: "Send report" });

		expect(result).toBeDisabled();
	});

	it("should send the screenshot the visitor chose with its note", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);
		const image = new File(["png"], "shot.png", { type: "image/png" });
		await user.upload(screen.getByTestId("screenshot-input"), image);
		await user.click(await screen.findByLabelText("Note for screenshot 1"));
		await user.paste("The red bar");

		const expectedResult = {
			captures: [{ note: "The red bar" }],
			images: [image],
		};

		await sendNote(user, "The total is wrong.");
		const result = {
			captures: sender.sent[0]?.captures,
			images: sender.sentScreenshots[0],
		};

		expect(result).toEqual(expectedResult);
	});

	it("should add the image when the visitor pastes one into the panel", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);
		const image = new File(["png"], "shot.png", { type: "image/png" });
		await user.click(screen.getByLabelText("What did you expect to see?"));

		const expectedResult = 1;

		await user.paste({ files: [image] } as unknown as DataTransfer);
		const result = (
			await screen.findAllByRole("button", { name: /^Remove screenshot/ })
		).length;

		expect(result).toBe(expectedResult);
	});

	it("should send no screenshot when the visitor removed it", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);
		const image = new File(["png"], "shot.png", { type: "image/png" });
		await user.upload(screen.getByTestId("screenshot-input"), image);
		await user.click(
			await screen.findByRole("button", { name: "Remove screenshot 1" }),
		);

		const expectedResult: Blob[] = [];

		await sendNote(user, "The total is wrong.");
		const result = sender.sentScreenshots[0];

		expect(result).toEqual(expectedResult);
	});
});
