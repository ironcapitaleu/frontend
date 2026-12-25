import userEvent from "@testing-library/user-event";
import { useState } from "react";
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
import {
	alwaysFailingCamera,
	alwaysHoldingCamera,
	alwaysShootingCamera,
	FAKE_MARK_IMAGE,
} from "../../test/fixtures/feedback/mark-camera";
import type { MarkCamera } from "../../lib/feedback/markCapture";
import { act, fireEvent, render, screen, waitFor } from "../../test/render";
import { Toaster, toast } from "../ui/sonner";
import { MAX_CAPTURE_NOTE_LENGTH, MAX_MARKS } from "../../lib/feedback/report";
import { FeedbackPanel, type FeedbackPanelProps } from "./FeedbackPanel";

function renderPanel(
	sender: RecordingFeedbackSender,
	onOpenChange: (open: boolean) => void = () => {},
) {
	render(
		<>
			<FeedbackPanel
				open
				onOpenChange={onOpenChange}
				marking={false}
				onMarkingChange={() => {}}
				sender={sender}
				captcha={alwaysPassingCaptcha}
			/>
			<Toaster />
		</>,
	);
	return userEvent.setup();
}

/** Renders the panel with a note before the bot check passes, and focuses "Send feedback". */
async function focusOffSendButton({
	onOpenChange = () => {},
	onMarkingChange = () => {},
}: Partial<Pick<FeedbackPanelProps, "onOpenChange" | "onMarkingChange">> = {}) {
	render(
		<FeedbackPanel
			open
			onOpenChange={onOpenChange}
			marking={false}
			onMarkingChange={onMarkingChange}
			sender={alwaysFilingSender()}
			captcha={alwaysBlockingCaptcha}
		/>,
	);
	const user = userEvent.setup();
	// The panel takes the focus one animation frame after it opens.
	await waitFor(() => {
		if (document.activeElement === document.body) {
			throw new Error("The panel does not have the focus yet");
		}
	});
	await user.type(screen.getByLabelText("What's on your mind?"), "Note");
	act(() => screen.getByRole("button", { name: "Send feedback" }).focus());
	return user;
}

function PanelWithPage({
	sender,
	camera = alwaysFailingCamera,
}: {
	sender: RecordingFeedbackSender;
	camera?: MarkCamera;
}) {
	const [open, setOpen] = useState(true);
	const [marking, setMarking] = useState(false);
	return (
		<>
			<p>Revenue 416.2</p>
			<p>Cost 221.0</p>
			<FeedbackPanel
				open={open}
				onOpenChange={setOpen}
				marking={marking}
				onMarkingChange={setMarking}
				sender={sender}
				captcha={alwaysPassingCaptcha}
				camera={camera}
			/>
		</>
	);
}

async function sendNote(
	user: ReturnType<typeof userEvent.setup>,
	note: string,
) {
	await user.click(screen.getByLabelText("What's on your mind?"));
	await user.paste(note);
	await user.click(screen.getByRole("button", { name: "Send feedback" }));
}

describe("FeedbackPanel", () => {
	afterEach(() => {
		act(() => toast.dismiss());
	});

	it("should send the note with its kind when the visitor picks one", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);

		const expectedResult = {
			kind: "broke",
			note: "The chart is empty.",
			answers: [],
		};

		await user.click(screen.getByRole("button", { name: "Bug" }));
		await sendNote(user, "The chart is empty.");
		const { kind, note, answers } = sender.sent[0] ?? {};
		const result = { kind, note, answers };

		expect(result).toEqual(expectedResult);
	});

	it("should send no kind when the visitor picks none", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);

		const expectedResult = null;

		await sendNote(user, "The chart is empty.");
		const result = sender.sent[0]?.kind;

		expect(result).toBe(expectedResult);
	});

	it("should send the page the visitor reports from when the visitor sends a report", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);

		const expectedResult = window.location.href;

		await sendNote(user, "The total is wrong.");
		const result = sender.sent[0]?.context["Sent from"];

		expect(result).toEqual(expectedResult);
	});

	it("should send nothing when the summary has no note and no mark", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);

		const expectedResult = 0;

		await user.click(screen.getByRole("button", { name: "Send feedback" }));
		const result = sender.sent.length;

		expect(result).toBe(expectedResult);
	});

	it("should ask for a note or a mark when the summary has neither", async () => {
		const user = renderPanel(alwaysFilingSender());

		const expectedResult = "Write a note or mark the page first.";

		await user.click(screen.getByRole("button", { name: "Send feedback" }));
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
		const result = screen.getByLabelText("What's on your mind?");

		expect(result).toHaveValue(expectedResult);
	});

	it("should ask the visitor to try again when the report fails", async () => {
		const user = renderPanel(alwaysFailingSender());

		const expectedResult = "Your feedback did not send. Try again.";

		await sendNote(user, "The total is wrong.");
		const result = await screen.findByText(expectedResult);

		expect(result).toBeInTheDocument();
	});

	it("should name the daily limit when the visitor sent too many reports", async () => {
		const user = renderPanel(alwaysLimitedSender());

		const expectedResult =
			"You've sent a lot of feedback today. Try again tomorrow.";

		await sendNote(user, "The total is wrong.");
		const result = await screen.findByText(expectedResult);

		expect(result).toBeInTheDocument();
	});

	it("should keep the send button off when the bot check has not passed", () => {
		render(
			<FeedbackPanel
				open
				onOpenChange={() => {}}
				marking={false}
				onMarkingChange={() => {}}
				sender={alwaysFilingSender()}
				captcha={alwaysBlockingCaptcha}
			/>,
		);

		const result = screen.getByRole("button", { name: "Send feedback" });

		expect(result).toHaveAttribute("aria-disabled", "true");
	});

	it("should start feedback mode when the visitor presses M on the send button that is off", async () => {
		const onMarkingChange = vi.fn();
		const user = await focusOffSendButton({ onMarkingChange });

		const expectedResult = [[true]];

		await user.keyboard("m");
		const result = onMarkingChange.mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should ask to discard when the visitor presses X on the send button that is off", async () => {
		const user = await focusOffSendButton();

		const expectedResult = "Discard your feedback? You cannot get it back.";

		await user.keyboard("x");
		const result = screen.getByRole("alert");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should close when the visitor presses Escape on the send button that is off", async () => {
		const onOpenChange = vi.fn();
		const user = await focusOffSendButton({ onOpenChange });

		const expectedResult = [[false]];

		await user.keyboard("{Escape}");
		const result = onOpenChange.mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should show a hint in the empty note when no kind is picked", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);

		const expectedResult = "Something you noticed, like or miss";

		const result = await screen.findByLabelText("What's on your mind?");

		expect(result).toHaveAttribute("placeholder", expectedResult);
	});

	it("should keep the note when the visitor closes and opens the panel again", async () => {
		const sender = alwaysFilingSender();
		const panel = (open: boolean) => (
			<FeedbackPanel
				open={open}
				onOpenChange={() => {}}
				marking={false}
				onMarkingChange={() => {}}
				sender={sender}
				captcha={alwaysPassingCaptcha}
			/>
		);
		const { rerender } = render(panel(true));
		const user = userEvent.setup();
		await user.click(screen.getByLabelText("What's on your mind?"));
		await user.paste("Revenue once");

		const expectedResult = "Revenue once";

		rerender(panel(false));
		rerender(panel(true));
		const result = await screen.findByLabelText("What's on your mind?");

		expect(result).toHaveValue(expectedResult);
	});

	it("should clear the note when the report is filed", async () => {
		const sender = alwaysFilingSender();
		const panel = (open: boolean) => (
			<FeedbackPanel
				open={open}
				onOpenChange={() => {}}
				marking={false}
				onMarkingChange={() => {}}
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

		const result = await screen.findByLabelText("What's on your mind?");

		expect(result).toHaveValue(expectedResult);
	});

	it("should send the report when the visitor presses Ctrl+Enter", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);
		await user.click(screen.getByLabelText("What's on your mind?"));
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
				marking={false}
				onMarkingChange={() => {}}
				sender={alwaysFilingSender()}
				captcha={passingOnceCaptcha}
			/>
		);
		const { rerender } = render(panel(true));
		rerender(panel(false));
		rerender(panel(true));

		const result = await screen.findByRole("button", { name: "Send feedback" });

		expect(result).toHaveAttribute("aria-disabled", "true");
	});

	it("should keep the send button off when a token arrives after the panel closed", async () => {
		const panel = (open: boolean) => (
			<FeedbackPanel
				open={open}
				onOpenChange={() => {}}
				marking={false}
				onMarkingChange={() => {}}
				sender={alwaysFilingSender()}
				captcha={recordingCaptcha}
			/>
		);
		const { rerender } = render(panel(true));
		rerender(panel(false));
		act(() => handRecordedToken(FAKE_CAPTCHA_TOKEN));
		rerender(panel(true));

		const result = await screen.findByRole("button", { name: "Send feedback" });

		expect(result).toHaveAttribute("aria-disabled", "true");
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
		await user.click(screen.getByLabelText("What's on your mind?"));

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

	it("should cut a screenshot note to the limit when the visitor writes a longer one", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);
		await user.upload(
			screen.getByTestId("screenshot-input"),
			new File(["png"], "shot.png", { type: "image/png" }),
		);
		await user.click(await screen.findByLabelText("Note for screenshot 1"));
		await user.paste("x".repeat(MAX_CAPTURE_NOTE_LENGTH + 1));

		const expectedResult = MAX_CAPTURE_NOTE_LENGTH;

		await sendNote(user, "The total is wrong.");
		const result = sender.sent[0]?.captures[0]?.note.length;

		expect(result).toBe(expectedResult);
	});

	it("should send nothing when a pasted screenshot is still being added", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);
		await user.click(screen.getByLabelText("What's on your mind?"));
		await user.paste("The total is wrong.");
		const form = screen
			.getByRole("button", { name: "Send feedback" })
			.closest("form");
		const image = new File(["png"], "shot.png", { type: "image/png" });

		const expectedResult = 0;

		fireEvent.paste(form as HTMLFormElement, {
			clipboardData: { files: [image] },
		});
		fireEvent.submit(form as HTMLFormElement);
		await screen.findByLabelText("Note for screenshot 1");
		const result = sender.sent.length;

		expect(result).toBe(expectedResult);
	});

	it("should add the image when the visitor drops it beside the zone", async () => {
		renderPanel(alwaysFilingSender());
		const form = screen
			.getByRole("button", { name: "Send feedback" })
			.closest("form");
		const image = new File(["png"], "shot.png", { type: "image/png" });

		const expectedResult = "Note for screenshot 1";

		fireEvent.drop(form as HTMLFormElement, {
			dataTransfer: { types: ["Files"], files: [image] },
		});
		const result = await screen.findByLabelText(expectedResult);

		expect(result).toBeInTheDocument();
	});

	it("should leave a text drop to the browser when the drag carries no files", () => {
		renderPanel(alwaysFilingSender());
		const field = screen.getByLabelText("What's on your mind?");

		const expectedResult = true;

		const result = fireEvent.drop(field, {
			dataTransfer: { types: ["text/plain"], files: [] },
		});

		expect(result).toBe(expectedResult);
	});

	it("should keep the page when the visitor drops a file beside the open panel", () => {
		renderPanel(alwaysFilingSender());
		const image = new File(["png"], "shot.png", { type: "image/png" });

		const expectedResult = false;

		const result = fireEvent.drop(document.body, {
			dataTransfer: { types: ["Files"], files: [image] },
		});

		expect(result).toBe(expectedResult);
	});

	it("should keep the drop cursor when a file is dragged over the panel", () => {
		renderPanel(alwaysFilingSender());
		const form = screen
			.getByRole("button", { name: "Send feedback" })
			.closest("form");
		const dataTransfer = { types: ["Files"], files: [], dropEffect: "copy" };

		const expectedResult = "copy";

		fireEvent.dragOver(form as HTMLFormElement, { dataTransfer });
		const result = dataTransfer.dropEffect;

		expect(result).toBe(expectedResult);
	});

	it("should show a no-drop cursor when a file is dragged over the page beside the panel", () => {
		renderPanel(alwaysFilingSender());
		const dataTransfer = { types: ["Files"], files: [], dropEffect: "copy" };

		const expectedResult = "none";

		fireEvent.dragOver(document.body, { dataTransfer });
		const result = dataTransfer.dropEffect;

		expect(result).toBe(expectedResult);
	});

	it("should say that a screenshot is being added when an image still shrinks", async () => {
		renderPanel(alwaysFilingSender());
		const form = screen
			.getByRole("button", { name: "Send feedback" })
			.closest("form");
		const image = new File(["png"], "shot.png", { type: "image/png" });

		const expectedResult = "Adding the screenshot…";

		fireEvent.paste(form as HTMLFormElement, {
			clipboardData: { files: [image] },
		});
		const result = screen.getByText(expectedResult);

		expect(result).toBeInTheDocument();
	});

	it("should clear the screenshots when the report is filed", async () => {
		const sender = alwaysFilingSender();
		const panel = (open: boolean) => (
			<FeedbackPanel
				open={open}
				onOpenChange={() => {}}
				marking={false}
				onMarkingChange={() => {}}
				sender={sender}
				captcha={alwaysPassingCaptcha}
			/>
		);
		const { rerender } = render(panel(true));
		const user = userEvent.setup();
		await user.upload(
			screen.getByTestId("screenshot-input"),
			new File(["png"], "shot.png", { type: "image/png" }),
		);
		await screen.findByLabelText("Note for screenshot 1");
		await sendNote(user, "The total is wrong.");
		rerender(panel(false));
		rerender(panel(true));

		await screen.findByLabelText("What's on your mind?");
		const result = screen.queryByLabelText("Note for screenshot 1");

		expect(result).toBeNull();
	});

	it("should clear the note when the visitor discards the report and confirms", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		await user.click(screen.getByLabelText("What's on your mind?"));
		await user.paste("Revenue once");
		await user.click(screen.getByRole("button", { name: "Discard" }));
		await user.click(screen.getByRole("button", { name: "Discard" }));

		const expectedResult = "Feedback (M)";

		const result = (await screen.findByTitle(/Feedback|summary/)).title;

		expect(result).toBe(expectedResult);
	});

	it("should keep the note when the visitor chooses Keep feedback", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		await user.click(screen.getByLabelText("What's on your mind?"));
		await user.paste("Revenue once");
		await user.click(screen.getByRole("button", { name: "Discard" }));
		await user.click(screen.getByRole("button", { name: "Keep feedback" }));

		const expectedResult = "Revenue once";

		const result = screen.getByLabelText("What's on your mind?");

		expect(result).toHaveValue(expectedResult);
	});

	it("should drop a screenshot that finishes after the visitor discards the report", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		fireEvent.change(screen.getByLabelText("What's on your mind?"), {
			target: { value: "Revenue once" },
		});
		const form = screen
			.getByRole("button", { name: "Send feedback" })
			.closest("form") as HTMLFormElement;
		const image = new File(["png"], "shot.png", { type: "image/png" });
		fireEvent.paste(form, { clipboardData: { files: [image] } });
		fireEvent.click(screen.getByRole("button", { name: "Discard" }));
		fireEvent.click(screen.getByRole("button", { name: "Discard" }));
		await act(async () => {});

		const expectedResult = "Feedback (M)";

		const result = (await screen.findByTitle(/Feedback|summary/)).title;

		expect(result).toBe(expectedResult);
	});

	it("should send nothing when the visitor presses Ctrl+Enter while Discard asks", async () => {
		const sender = alwaysFilingSender();
		const user = renderPanel(sender);
		await user.click(screen.getByLabelText("What's on your mind?"));
		await user.paste("The total is wrong.");
		await user.click(screen.getByRole("button", { name: "Discard" }));
		await user.keyboard("{Control>}{Enter}{/Control}");

		const expectedResult = 0;

		const result = sender.sent.length;

		expect(result).toBe(expectedResult);
	});

	it("should show no Discard when the report is not started", () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);

		const expectedResult = null;

		const result = screen.queryByRole("button", { name: "Discard" });

		expect(result).toBe(expectedResult);
	});

	it("should open the panel when the visitor presses the button of a started report", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		await user.click(screen.getByLabelText("What's on your mind?"));
		await user.paste("Revenue once");
		await user.keyboard("{Escape}");
		await user.click(
			await screen.findByRole("button", { name: "Open your summary" }),
		);

		const expectedResult = "Revenue once";

		const result = await screen.findByLabelText("What's on your mind?");

		expect(result).toHaveValue(expectedResult);
	});

	it("should count the marks on the button when a started report has marks", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Mark the page" }));
		await user.click(screen.getByText("Revenue 416.2"));
		await user.type(
			screen.getByLabelText("What's on your mind here?"),
			"410.0",
		);
		await user.click(screen.getByRole("button", { name: "Save" }));
		await user.click(screen.getByRole("button", { name: "Open summary" }));
		await screen.findByRole("button", { name: "Send feedback" });
		await user.keyboard("{Escape}");

		const expectedResult = "Open your summary, 1 mark";

		const result = (await screen.findByTitle(/summary/)).title;

		expect(result).toBe(expectedResult);
	});

	it("should focus the panel and not the name of a mark when the summary opens with marks", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Mark the page" }));
		await user.click(screen.getByText("Revenue 416.2"));
		await user.type(
			screen.getByLabelText("What's on your mind here?"),
			"410.0",
		);
		await user.click(screen.getByRole("button", { name: "Save" }));
		await user.click(screen.getByRole("button", { name: "Open summary" }));

		const expectedResult = await screen.findByRole("dialog");

		// The dialog takes the focus one animation frame after it appears.
		await waitFor(() => {
			const result = document.activeElement;
			expect(result).toBe(expectedResult);
		});
	});

	it("should send no kind when the visitor picks one and writes no note", async () => {
		const sender = alwaysFilingSender();
		render(<PanelWithPage sender={sender} />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Bug" }));
		await user.click(screen.getByRole("button", { name: "Mark the page" }));
		await user.click(screen.getByText("Revenue 416.2"));
		await user.type(
			screen.getByLabelText("What's on your mind here?"),
			"410.0",
		);
		await user.click(screen.getByRole("button", { name: "Save" }));
		await user.click(screen.getByRole("button", { name: "Open summary" }));
		await user.click(
			await screen.findByRole("button", { name: "Send feedback" }),
		);

		const expectedResult = null;

		const result = sender.sent[0]?.kind;

		expect(result).toBe(expectedResult);
	});

	it("should open feedback mode when the summary is full, so the visitor can edit a note", async () => {
		const values = Array.from({ length: MAX_MARKS }, (_, index) => `V${index}`);
		render(
			<>
				{values.map((value) => (
					<p key={value}>{value}</p>
				))}
				<PanelWithPage sender={alwaysFilingSender()} />
			</>,
		);
		const press = (name: string) =>
			fireEvent.click(screen.getByRole("button", { name }));
		press("Mark the page");
		for (const value of values) {
			fireEvent.click(screen.getByText(value));
			fireEvent.change(screen.getByLabelText("What's on your mind here?"), {
				target: { value: "Odd" },
			});
			press("Save");
		}
		press("Open summary");
		// The screenshots of the marks end after the clicks.
		await act(async () => {});
		press("Add a mark");

		const expectedResult = "Feedback mode";

		const result = screen.getByRole("region", { name: expectedResult });

		expect(result).toBeInTheDocument();
	});

	it("should keep the kind buttons when the visitor takes the kind back and the summary has a mark", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Bug" }));
		await user.click(screen.getByRole("button", { name: "Mark the page" }));
		await user.click(screen.getByText("Revenue 416.2"));
		await user.type(
			screen.getByLabelText("What's on your mind here?"),
			"410.0",
		);
		await user.click(screen.getByRole("button", { name: "Save" }));
		await user.click(screen.getByRole("button", { name: "Open summary" }));
		await user.click(await screen.findByRole("button", { name: "Bug" }));

		const expectedResult = "false";

		const result = screen
			.getByRole("button", { name: "Bug" })
			.getAttribute("aria-pressed");

		expect(result).toBe(expectedResult);
	});

	it("should keep the marks when the visitor leaves the paused mode with Escape", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Mark the page" }));
		await user.click(screen.getByText("Revenue 416.2"));
		await user.type(
			screen.getByLabelText("What's on your mind here?"),
			"410.0",
		);
		await user.click(screen.getByRole("button", { name: "Save" }));

		const expectedResult = "Open your summary, 1 mark";

		await user.keyboard("{Escape}{Escape}");
		const result = screen.getByRole("button", { name: expectedResult });

		expect(result).toBeInTheDocument();
	});

	it("should focus the Feedback button when the visitor leaves the paused mode", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Mark the page" }));

		await user.keyboard("{Escape}{Escape}");
		const result = screen.getByRole("button", { name: /feedback/i });

		expect(result).toHaveFocus();
	});

	it("should start feedback mode when the visitor presses M on the page", async () => {
		const onMarkingChange = vi.fn();
		render(
			<FeedbackPanel
				open={false}
				onOpenChange={() => {}}
				marking={false}
				onMarkingChange={onMarkingChange}
				sender={alwaysFilingSender()}
				captcha={alwaysPassingCaptcha}
			/>,
		);

		const expectedResult = [[true]];

		await userEvent.setup().keyboard("m");
		const result = onMarkingChange.mock.calls;

		expect(result).toEqual(expectedResult);
	});

	it("should start feedback mode when the visitor presses M in the open panel", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Bug" }));

		const expectedResult = "Feedback mode";

		await user.keyboard("m");
		const result = screen.getByRole("region", { name: expectedResult });

		expect(result).toBeInTheDocument();
	});

	it("should type an m when the visitor presses M in the note", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		const note = screen.getByLabelText("What's on your mind?");

		const expectedResult = "m";

		await user.type(note, "m");

		expect(note).toHaveValue(expectedResult);
	});

	it("should stay off when the visitor presses M in an open dialog", async () => {
		const onMarkingChange = vi.fn();
		render(
			<>
				<div role="dialog" aria-label="Menu" />
				<FeedbackPanel
					open={false}
					onOpenChange={() => {}}
					marking={false}
					onMarkingChange={onMarkingChange}
					sender={alwaysFilingSender()}
					captcha={alwaysPassingCaptcha}
				/>
			</>,
		);

		const expectedResult = 0;

		await userEvent.setup().keyboard("m");
		const result = onMarkingChange.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should end feedback mode when the visitor discards the report in the bar", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Mark the page" }));
		await user.click(screen.getByText("Revenue 416.2"));
		await user.type(
			screen.getByLabelText("What's on your mind here?"),
			"410.0",
		);
		await user.click(screen.getByRole("button", { name: "Save" }));
		await user.click(screen.getByRole("button", { name: "Discard" }));
		await user.click(screen.getByRole("button", { name: "Discard" }));

		const expectedResult = null;

		const result = screen.queryByRole("region", { name: "Feedback mode" });

		expect(result).toBe(expectedResult);
	});

	it("should focus the Feedback button when the visitor discards the report in the bar", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Mark the page" }));
		await user.click(screen.getByText("Revenue 416.2"));
		await user.type(
			screen.getByLabelText("What's on your mind here?"),
			"410.0",
		);
		await user.click(screen.getByRole("button", { name: "Save" }));
		await user.click(screen.getByRole("button", { name: "Discard" }));
		await user.click(screen.getByRole("button", { name: "Discard" }));

		const expectedResult = await screen.findByTitle("Feedback (M)");

		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});

	it("should ignore a held Enter on Discard when the visitor keeps the report in the panel", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		await user.click(screen.getByLabelText("What's on your mind?"));
		await user.paste("Revenue once");
		await user.click(screen.getByRole("button", { name: "Discard" }));
		await user.click(screen.getByRole("button", { name: "Keep feedback" }));

		// `fireEvent` returns `false` when a handler prevented the default, which is the press.
		const expectedResult = false;

		const result = fireEvent.keyDown(
			screen.getByRole("button", { name: "Discard" }),
			{ key: "Enter", repeat: true },
		);

		expect(result).toBe(expectedResult);
	});

	it("should focus the Feedback button when Escape closes the panel", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		await user.keyboard("{Escape}");

		const expectedResult = await screen.findByTitle("Feedback (M)");

		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});

	it("should send the marks when the visitor marks a value on the page and sends the report", async () => {
		const sender = alwaysFilingSender();
		render(<PanelWithPage sender={sender} />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Mark the page" }));
		await user.click(screen.getByText("Revenue 416.2"));
		await user.type(
			screen.getByLabelText("What's on your mind here?"),
			"410.0",
		);
		await user.click(screen.getByRole("button", { name: "Save" }));
		await user.click(screen.getByRole("button", { name: "Open summary" }));
		await user.click(
			await screen.findByRole("button", { name: "Send feedback" }),
		);

		const expectedResult = [
			{
				page: "/",
				seen: expect.stringMatching(
					/^(dark|light) theme, \d+ × \d+ window, \d{4}-/,
				),
				value: "Revenue 416.2",
				selector: "body > div:nth-of-type(1) > p:nth-of-type(1)",
				label: "",
				name: "",
				kind: null,
				note: "410.0",
				capture: null,
			},
		];

		const result = sender.sent[0]?.marks;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the first mark when the visitor removes a mark made in a second session", async () => {
		render(<PanelWithPage sender={alwaysFilingSender()} />);
		const user = userEvent.setup();
		const markValue = async (text: string) => {
			await user.click(screen.getByText(text));
			await user.type(
				screen.getByLabelText("What's on your mind here?"),
				"Less",
			);
			await user.click(screen.getByRole("button", { name: "Save" }));
			await user.click(screen.getByRole("button", { name: "Open summary" }));
		};
		await user.click(screen.getByRole("button", { name: "Mark the page" }));
		await markValue("Revenue 416.2");
		await user.click(await screen.findByRole("button", { name: "Add a mark" }));
		await markValue("Cost 221.0");
		await user.click(
			await screen.findByRole("button", { name: "Remove mark 2, Cost 221.0" }),
		);

		const expectedResult = 1;

		const result = screen.getAllByRole("button", {
			name: /^Remove mark/,
		}).length;

		expect(result).toBe(expectedResult);
	});

	it("should send the screenshot of a mark with the report when the camera takes one", async () => {
		const sender = alwaysFilingSender();
		render(<PanelWithPage sender={sender} camera={alwaysShootingCamera} />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Mark the page" }));
		await user.click(screen.getByText("Revenue 416.2"));
		await user.type(
			screen.getByLabelText("What's on your mind here?"),
			"410.0",
		);
		await user.click(screen.getByRole("button", { name: "Save" }));
		await user.click(screen.getByRole("button", { name: "Open summary" }));
		await user.click(
			await screen.findByRole("button", { name: "Send feedback" }),
		);

		const expectedResult = [FAKE_MARK_IMAGE];

		const result = sender.sentScreenshots[0];

		expect(result).toEqual(expectedResult);
	});

	it("should keep the send button off when the screenshot of a mark is still on the way", async () => {
		const held = alwaysHoldingCamera();
		render(
			<PanelWithPage sender={alwaysFilingSender()} camera={held.camera} />,
		);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Mark the page" }));
		await user.click(screen.getByText("Revenue 416.2"));
		await user.type(
			screen.getByLabelText("What's on your mind here?"),
			"410.0",
		);
		await user.click(screen.getByRole("button", { name: "Save" }));
		await user.click(screen.getByRole("button", { name: "Open summary" }));

		const result = await screen.findByRole("button", { name: "Send feedback" });

		expect(result).toHaveAttribute("aria-disabled", "true");
	});

	it("should send no screenshot when the visitor removes the mark while its screenshot is taken", async () => {
		const held = alwaysHoldingCamera();
		const sender = alwaysFilingSender();
		render(<PanelWithPage sender={sender} camera={held.camera} />);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Mark the page" }));
		await user.click(screen.getByText("Revenue 416.2"));
		await user.type(
			screen.getByLabelText("What's on your mind here?"),
			"410.0",
		);
		await user.click(screen.getByRole("button", { name: "Save" }));
		await user.click(screen.getByRole("button", { name: "Open summary" }));
		await user.click(
			await screen.findByRole("button", {
				name: "Remove mark 1, Revenue 416.2",
			}),
		);
		await user.click(screen.getByLabelText("What's on your mind?"));
		await user.paste("The total is wrong.");
		await act(async () => held.release(FAKE_MARK_IMAGE));
		await user.click(screen.getByRole("button", { name: "Send feedback" }));

		const expectedResult: Blob[] = [];

		const result = sender.sentScreenshots[0];

		expect(result).toEqual(expectedResult);
	});

	it("should turn the send button on when the screenshot of a mark arrives", async () => {
		const held = alwaysHoldingCamera();
		render(
			<PanelWithPage sender={alwaysFilingSender()} camera={held.camera} />,
		);
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Mark the page" }));
		await user.click(screen.getByText("Revenue 416.2"));
		await user.type(
			screen.getByLabelText("What's on your mind here?"),
			"410.0",
		);
		await user.click(screen.getByRole("button", { name: "Save" }));
		await user.click(screen.getByRole("button", { name: "Open summary" }));
		await act(async () => held.release(FAKE_MARK_IMAGE));

		const result = await screen.findByRole("button", { name: "Send feedback" });

		expect(result).not.toHaveAttribute("aria-disabled", "true");
	});
});
