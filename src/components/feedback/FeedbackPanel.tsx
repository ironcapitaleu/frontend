import { type SubmitEvent, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
	Sheet,
	SheetBody,
	SheetContent,
	SheetDescription,
	SheetTitle,
} from "@/components/ui/sheet";
import { toast } from "@/components/ui/sonner";
import { Textarea } from "@/components/ui/textarea";
import { useThemeContext } from "@/contexts/ThemeContext";
import type { CaptchaHandle, CaptchaWidget } from "@/lib/captcha/captcha";
import { turnstileCaptcha } from "@/lib/captcha/turnstileCaptcha";
import {
	type FeedbackSender,
	fetchFeedbackSender,
} from "@/lib/feedback/feedbackSender";
import { feedbackContext, readPageFacts } from "@/lib/feedback/pageContext";
import {
	type FeedbackKind,
	type FeedbackOutcome,
	MAX_NOTE_LENGTH,
} from "@/lib/feedback/report";

/** The props of {@link FeedbackPanel}. */
export interface FeedbackPanelProps {
	/** Whether the panel is open. */
	open: boolean;
	/** Called when the panel asks to open or close, as on Escape or after a report is filed. */
	onOpenChange: (open: boolean) => void;
	/**
	 * The port that sends the report. Defaults to the `/api/feedback` function. A test or a story
	 * injects a fake from `src/test/fixtures/feedback/`.
	 */
	sender?: FeedbackSender;
	/**
	 * The bot check. Defaults to Cloudflare Turnstile. A test or a story injects a fake from
	 * `src/test/fixtures/captcha/`.
	 */
	captcha?: CaptchaWidget;
}

const KINDS: readonly {
	kind: FeedbackKind;
	label: string;
	question: string;
}[] = [
	{
		kind: "looks-wrong",
		label: "Something looks wrong",
		question: "What did you expect to see?",
	},
	{
		kind: "broke",
		label: "Something broke",
		question: "What were you doing when it broke?",
	},
	{ kind: "idea", label: "An idea", question: "What would you like to see?" },
];

/** The toast of each outcome other than `filed`. */
const FAILURE_TOASTS: Record<Exclude<FeedbackOutcome, "filed">, string> = {
	invalid: "Your report did not send. Try again.",
	"not-human": "Your report did not send. Try again.",
	failed: "Your report did not send. Try again.",
	limited: "You've sent a lot of reports today. Try again tomorrow.",
};

const defaultSender = fetchFeedbackSender();

/**
 * The feedback panel: a side sheet where a visitor reports what looks wrong, what broke, or an
 * idea. It lists every fact it sends under "Also sent", so the visitor sees all that leaves the
 * page. A toast reports the outcome. The draft stays when the panel closes or a send fails, and
 * clears once the report is filed.
 */
export function FeedbackPanel({
	open,
	onOpenChange,
	sender = defaultSender,
	captcha: Captcha = turnstileCaptcha,
}: FeedbackPanelProps) {
	const { resolvedTheme } = useThemeContext();
	const [kind, setKind] = useState<FeedbackKind>("looks-wrong");
	const [note, setNote] = useState("");
	const [noteMissing, setNoteMissing] = useState(false);
	const [context, setContext] = useState<Record<string, string>>({});
	const [humanToken, setHumanToken] = useState<string | null>(null);
	const [isSending, setIsSending] = useState(false);
	const captchaRef = useRef<CaptchaHandle>(null);
	const question = KINDS.find((entry) => entry.kind === kind)?.question;

	useEffect(() => {
		// The facts are read once per opening, so the list shows what the report sends.
		if (open) {
			setContext(feedbackContext(readPageFacts(resolvedTheme)));
		}
	}, [open, resolvedTheme]);

	const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		if (note.trim() === "") {
			setNoteMissing(true);
			return;
		}
		if (humanToken === null) {
			return;
		}
		setIsSending(true);
		const outcome = await sender.send({
			kind,
			note,
			captures: [],
			context,
			consoleErrors: [],
			failedRequests: [],
			humanToken,
		});
		setIsSending(false);
		// A Turnstile token counts once, so the next send needs a new one.
		setHumanToken(null);
		captchaRef.current?.reset();
		if (outcome === "filed") {
			toast.success("Thank you. Our team reads every report.");
			setKind("looks-wrong");
			setNote("");
			onOpenChange(false);
			return;
		}
		toast.error(FAILURE_TOASTS[outcome]);
	};

	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent side="right">
				<form
					onSubmit={handleSubmit}
					noValidate
					className="flex min-h-0 flex-1 flex-col"
				>
					<SheetBody className="flex flex-col gap-6">
						<div className="flex flex-col gap-2 pr-12">
							<SheetTitle className="font-classic text-3xl">
								Send feedback
							</SheetTitle>
							<SheetDescription className="text-sm">
								Tell us what you saw on this page. We send no reply.
							</SheetDescription>
						</div>

						<fieldset className="flex flex-col gap-3">
							<legend className="mb-3 text-sm font-medium">
								What is this about?
							</legend>
							<RadioGroup
								value={kind}
								onValueChange={(value) => setKind(value as FeedbackKind)}
							>
								{KINDS.map((entry) => (
									<div key={entry.kind} className="flex items-center gap-3">
										<RadioGroupItem
											id={`feedback-kind-${entry.kind}`}
											value={entry.kind}
										/>
										<Label htmlFor={`feedback-kind-${entry.kind}`}>
											{entry.label}
										</Label>
									</div>
								))}
							</RadioGroup>
						</fieldset>

						<div className="flex flex-col gap-2">
							<Label htmlFor="feedback-note">{question}</Label>
							<Textarea
								id="feedback-note"
								rows={5}
								maxLength={MAX_NOTE_LENGTH}
								value={note}
								aria-invalid={noteMissing}
								{...(noteMissing && {
									"aria-describedby": "feedback-note-error",
								})}
								onChange={(event) => {
									setNote(event.target.value);
									setNoteMissing(false);
								}}
							/>
							{noteMissing ? (
								<p
									id="feedback-note-error"
									className="text-xs text-destructive"
								>
									Write a note first.
								</p>
							) : null}
						</div>

						<section
							aria-labelledby="feedback-also-sent"
							className="flex flex-col gap-2"
						>
							<h3
								id="feedback-also-sent"
								className="font-sans text-sm font-medium"
							>
								Also sent
							</h3>
							<dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs">
								{Object.entries(context).map(([label, value]) => (
									<div key={label} className="contents">
										<dt className="text-muted-foreground">{label}</dt>
										<dd className="font-monospace break-all">{value}</dd>
									</div>
								))}
							</dl>
						</section>

						<Captcha
							ref={captchaRef}
							onToken={setHumanToken}
							onTokenLost={() => setHumanToken(null)}
						/>
					</SheetBody>

					<div className="flex justify-end border-t border-border p-6">
						<Button
							type="submit"
							className="btn-tactile"
							disabled={isSending || humanToken === null}
						>
							{isSending ? "Sending…" : "Send report"}
						</Button>
					</div>
				</form>
			</SheetContent>
		</Sheet>
	);
}
