import { type SubmitEvent, useEffect, useRef, useState } from "react";

import { ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Sheet,
	SheetBody,
	SheetContent,
	SheetDescription,
	SheetTitle,
} from "@/components/ui/sheet";
import { toast } from "@/components/ui/sonner";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useThemeContext } from "@/contexts/ThemeContext";
import type { CaptchaHandle, CaptchaWidget } from "@/lib/captcha/captcha";
import { turnstileCaptcha } from "@/lib/captcha/turnstileCaptcha";
import {
	type DraftProblems,
	draftAnswers,
	draftProblems,
	EMPTY_DRAFT,
	type FeedbackDraft,
} from "@/lib/feedback/draft";
import {
	type FeedbackSender,
	fetchFeedbackSender,
} from "@/lib/feedback/feedbackSender";
import { feedbackContext, readPageFacts } from "@/lib/feedback/pageContext";
import {
	FEEDBACK_KINDS,
	FEEDBACK_QUESTIONS,
	type FeedbackKind,
} from "@/lib/feedback/questionnaire";
import { type FeedbackOutcome, MAX_NOTE_LENGTH } from "@/lib/feedback/report";
import { cn } from "@/lib/utils";

import { KindQuestions, Reveal } from "./KindQuestions";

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

/** The toast of each outcome other than `filed`. */
const FAILURE_TOASTS: Record<Exclude<FeedbackOutcome, "filed">, string> = {
	invalid: "Your report did not send. Try again.",
	"not-human": "Your report did not send. Try again.",
	failed: "Your report did not send. Try again.",
	limited: "You've sent a lot of reports today. Try again tomorrow.",
};

const defaultSender = fetchFeedbackSender();

/**
 * The feedback panel: a side sheet that guides a visitor through a report. The visitor picks one
 * kind or more, and each kind asks its questions with chips first and one written answer. The
 * panel fills in the facts of the page and lists them under "Also sent". ⌘Enter or Ctrl+Enter
 * sends. A toast reports the outcome. The draft stays when the panel closes, the visitor moves to
 * another page, or a send fails, and clears once the report is filed.
 */
export function FeedbackPanel({
	open,
	onOpenChange,
	sender = defaultSender,
	captcha: Captcha = turnstileCaptcha,
}: FeedbackPanelProps) {
	const { resolvedTheme } = useThemeContext();
	const [draft, setDraft] = useState<FeedbackDraft>(EMPTY_DRAFT);
	const [problems, setProblems] = useState<DraftProblems>({});
	const [context, setContext] = useState<Record<string, string>>({});
	const [humanToken, setHumanToken] = useState<string | null>(null);
	const [isSending, setIsSending] = useState(false);
	const captchaRef = useRef<CaptchaHandle>(null);
	// The page of the first opening of a draft. A visitor can close the panel, look around or take
	// a screenshot, and open it again on another page. The report names both pages.
	const startUrl = useRef<string | null>(null);

	useEffect(() => {
		// The facts are read once per opening, so the list shows what the report sends.
		if (open) {
			startUrl.current ??= window.location.href;
			setContext(
				feedbackContext(readPageFacts(resolvedTheme, startUrl.current)),
			);
		}
	}, [open, resolvedTheme]);

	const changeDraft = (next: FeedbackDraft) => {
		setDraft(next);
		setProblems({});
	};

	const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		const found = draftProblems(draft);
		if (Object.keys(found).length > 0) {
			setProblems(found);
			return;
		}
		if (humanToken === null || isSending) {
			return;
		}
		setIsSending(true);
		const outcome = await sender.send({
			answers: draftAnswers(draft),
			note: draft.note,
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
			toast.success("Thank you for your feedback.");
			setDraft(EMPTY_DRAFT);
			startUrl.current = null;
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
					onKeyDown={(event) => {
						if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
							event.currentTarget.requestSubmit();
						}
					}}
					noValidate
					className="flex min-h-0 flex-1 flex-col"
				>
					<SheetBody className="flex flex-col gap-6">
						<div className="flex flex-col gap-2 pr-12">
							<SheetTitle className="font-classic text-3xl">
								Send feedback
							</SheetTitle>
							<SheetDescription className="text-left text-sm">
								Tell us what you saw. Close the panel to look again, and your
								answers stay.
							</SheetDescription>
						</div>

						<div className="flex flex-col gap-2">
							<p id="feedback-kinds" className="text-sm font-medium">
								What is this about?
							</p>
							<ToggleGroup
								multiple
								variant="outline"
								spacing={2}
								aria-labelledby="feedback-kinds"
								value={[...draft.kinds]}
								onValueChange={(kinds) =>
									changeDraft({ ...draft, kinds: kinds as FeedbackKind[] })
								}
								className="w-full flex-wrap"
							>
								{FEEDBACK_KINDS.map((kind) => (
									<ToggleGroupItem
										key={kind}
										value={kind}
										className="rounded-full px-4"
									>
										{FEEDBACK_QUESTIONS[kind].title}
									</ToggleGroupItem>
								))}
							</ToggleGroup>
							{problems.kinds === undefined ? null : (
								<p className="text-xs text-destructive">{problems.kinds}</p>
							)}
						</div>

						{/* One wrapper, so a folded kind adds no gap. */}
						<div className="flex flex-col">
							{FEEDBACK_KINDS.map((kind) => (
								<KindQuestions
									key={kind}
									kind={kind}
									shown={draft.kinds.includes(kind)}
									draft={draft.answers[kind]}
									onChange={(answer) =>
										changeDraft({
											...draft,
											answers: { ...draft.answers, [kind]: answer },
										})
									}
									problem={problems[kind] ?? null}
								/>
							))}
						</div>

						<div className="-mt-6 flex flex-col gap-2 border-t border-border pt-6">
							<Label htmlFor="feedback-note">
								Anything else?{" "}
								<span className="font-normal text-muted-foreground">
									(optional)
								</span>
							</Label>
							<Input
								id="feedback-note"
								maxLength={MAX_NOTE_LENGTH}
								value={draft.note}
								onChange={(event) =>
									changeDraft({ ...draft, note: event.target.value })
								}
							/>
						</div>

						<AlsoSent context={context} />

						<Captcha
							ref={captchaRef}
							onToken={setHumanToken}
							onTokenLost={() => setHumanToken(null)}
						/>
					</SheetBody>

					<div className="flex items-center justify-between gap-4 border-t border-border p-6">
						<span className="hidden text-xs text-muted-foreground sm:inline">
							⌘Enter to send
						</span>
						<Button
							type="submit"
							className="btn-tactile ml-auto"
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

/** The facts the report sends besides the answers, folded under one line until opened. */
function AlsoSent({ context }: { context: Record<string, string> }) {
	const [isOpen, setIsOpen] = useState(false);
	const labels = Object.keys(context).join(", ").toLowerCase();

	return (
		<section className="flex flex-col gap-2">
			<button
				type="button"
				aria-expanded={isOpen}
				aria-controls="feedback-also-sent"
				onClick={() => setIsOpen((open) => !open)}
				className="flex cursor-pointer items-center gap-2 text-left text-xs text-muted-foreground transition-colors hover:text-foreground"
			>
				<ChevronDown
					aria-hidden="true"
					className={cn(
						"size-3.5 shrink-0 transition-transform",
						isOpen ? "rotate-0" : "-rotate-90",
					)}
				/>
				Also sent: {labels}
			</button>
			<Reveal shown={isOpen}>
				<dl
					id="feedback-also-sent"
					className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 pt-1 text-xs"
				>
					{Object.entries(context).map(([label, value]) => (
						<div key={label} className="contents">
							<dt className="text-muted-foreground">{label}</dt>
							<dd className="font-monospace break-all">{value}</dd>
						</div>
					))}
				</dl>
			</Reveal>
		</section>
	);
}
