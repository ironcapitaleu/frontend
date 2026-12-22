import {
	type ClipboardEvent,
	type DragEvent,
	type SubmitEvent,
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";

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
import { shareableAddress } from "@/lib/feedback/address";
import {
	type DraftProblems,
	draftAnswers,
	draftCaptures,
	draftImages,
	draftMarks,
	draftProblems,
	EMPTY_DRAFT,
	type FeedbackDraft,
	isDraftStarted,
} from "@/lib/feedback/draft";
import {
	type FeedbackSender,
	fetchFeedbackSender,
} from "@/lib/feedback/feedbackSender";
import { isDialogOpen, isShortcut, SUBMIT_KEYS } from "@/lib/feedback/keys";
import {
	captureMark,
	imageWithin,
	MARK_CAPTURE_TIMEOUT_MS,
	type MarkCamera,
} from "@/lib/feedback/markCapture";
import { feedbackContext, readPageFacts } from "@/lib/feedback/pageContext";
import {
	FEEDBACK_KINDS,
	FEEDBACK_QUESTIONS,
	type FeedbackKind,
} from "@/lib/feedback/questionnaire";
import { type FeedbackOutcome, MAX_NOTE_LENGTH } from "@/lib/feedback/report";
import {
	addScreenshots,
	carriesFiles,
	shrinkScreenshot,
} from "@/lib/feedback/screenshots";

import { moveFocusByArrow } from "./arrowKeys";
import { DiscardQuestion } from "./DiscardQuestion";
import { FeedbackLauncher } from "./FeedbackLauncher";
import { FeedbackMode } from "./FeedbackMode";
import { KeyHint } from "./KeyHint";
import { KindQuestions } from "./KindQuestions";
import { MarkList } from "./MarkList";
import { ScreenshotField } from "./ScreenshotField";

/** The props of {@link FeedbackPanel}. */
export interface FeedbackPanelProps {
	/** Whether the panel is open. */
	open: boolean;
	/** Called when the panel asks to open or close, as on Escape or after a report is filed. */
	onOpenChange: (open: boolean) => void;
	/** Whether feedback mode is on. The panel stays closed while the visitor marks the page. */
	marking: boolean;
	/** Called when the panel asks to start or end feedback mode. */
	onMarkingChange: (marking: boolean) => void;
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
	/**
	 * Takes the screenshot of a mark. Defaults to {@link captureMark}. A test injects a fake from
	 * `src/test/fixtures/feedback/`, as a test browser cannot draw the page.
	 */
	camera?: MarkCamera;
}

/** The toast of each outcome other than `filed`. */
const FAILURE_TOASTS: Record<Exclude<FeedbackOutcome, "filed">, string> = {
	invalid: "Your report did not send.",
	"not-human": "Your report did not send. Try again.",
	failed: "Your report did not send. Try again.",
	limited: "You've sent a lot of reports today. Try again tomorrow.",
};

const defaultSender = fetchFeedbackSender();

/**
 * The feedback panel: a side sheet that guides a visitor through a report. The visitor picks one
 * kind or more, and each kind asks its questions with chips first and one written answer. The
 * report also carries the facts of the page, such as its URL and theme, for the team. The panel
 * does not show them. "Mark on the page" hides the panel and starts feedback mode, where the
 * visitor clicks a value and writes a note about it. The marks join the
 * draft. ⌘Enter or Ctrl+Enter sends. A toast reports the outcome. The draft stays when the panel
 * closes, the visitor moves to another page, or a send fails, and clears once the report is filed
 * or the visitor discards it, in the panel or in the bar of feedback mode. Each discard asks first.
 * While the panel and the mode are closed, the round Feedback button shows: it starts feedback
 * mode, and once a report is started it counts the marks and opens the panel again. The M key
 * starts feedback mode from any page, with the marks of a started report in place.
 */
export function FeedbackPanel({
	open,
	onOpenChange,
	marking,
	onMarkingChange,
	sender = defaultSender,
	captcha: Captcha = turnstileCaptcha,
	camera = captureMark,
}: FeedbackPanelProps) {
	const { resolvedTheme } = useThemeContext();
	const [draft, setDraft] = useState<FeedbackDraft>(EMPTY_DRAFT);
	const [problems, setProblems] = useState<DraftProblems>({});
	const [screenshotProblem, setScreenshotProblem] = useState<string | null>(
		null,
	);
	const draftRef = useRef(draft);
	// Counts the drafts that were filed or discarded. An image that finishes shrinking after
	// that belongs to the old draft, so it is dropped.
	const draftGeneration = useRef(0);
	// The images that are still shrinking or being taken. The send waits for them, so none misses
	// its report. Only the screenshots the visitor adds show in the Screenshots field.
	const [pendingImages, setPendingImages] = useState(0);
	const [pendingScreenshots, setPendingScreenshots] = useState(0);
	const pendingImagesRef = useRef(0);
	const nextScreenshotId = useRef(0);
	const [context, setContext] = useState<Record<string, string>>({});
	const [humanToken, setHumanToken] = useState<string | null>(null);
	const [isSending, setIsSending] = useState(false);
	const [isDiscarding, setIsDiscarding] = useState(false);
	// A kept report gives the focus back to Discard, so a keyboard visitor stays where they were.
	const discardButton = useRef<HTMLButtonElement>(null);
	const wasDiscarding = useRef(false);
	useEffect(() => {
		if (wasDiscarding.current && !isDiscarding) {
			discardButton.current?.focus();
		}
		wasDiscarding.current = isDiscarding;
	}, [isDiscarding]);
	const captchaRef = useRef<CaptchaHandle>(null);
	// The page of the first opening of a draft. A visitor can close the panel, look around or take
	// a screenshot, and open it again on another page. The report names both pages.
	const startUrl = useRef<string | null>(null);
	const isOpen = useRef(open);
	useLayoutEffect(() => {
		isOpen.current = open;
	}, [open]);
	// The sheet keeps the bot check mounted while it slides out, so a token can still arrive then.
	const acceptToken = useCallback((token: string) => {
		if (isOpen.current) {
			setHumanToken(token);
		}
	}, []);

	useEffect(() => {
		// Feedback mode can start a draft before the panel first opens.
		if (marking) {
			startUrl.current ??= shareableAddress(window.location.href).href;
		}
	}, [marking]);

	useEffect(() => {
		if (!open) {
			// The bot check unmounts with the sheet, so its token can expire unseen.
			setHumanToken(null);
			return;
		}
		// The facts are read once per opening, on the page the visitor looks at.
		startUrl.current ??= shareableAddress(window.location.href).href;
		setContext(feedbackContext(readPageFacts(resolvedTheme, startUrl.current)));
	}, [open, resolvedTheme]);

	useEffect(() => {
		if (!open) {
			return;
		}
		// A file dropped on the dimmed page beside the sheet would replace the page and lose the draft.
		const keepPage = (event: globalThis.DragEvent) => {
			// The form already took a drop inside the sheet.
			if (
				event.defaultPrevented ||
				event.dataTransfer === null ||
				!carriesFiles(event.dataTransfer)
			) {
				return;
			}
			event.preventDefault();
			// The cursor says "no", since a drop here adds nothing.
			event.dataTransfer.dropEffect = "none";
		};
		window.addEventListener("dragover", keepPage);
		window.addEventListener("drop", keepPage);
		return () => {
			window.removeEventListener("dragover", keepPage);
			window.removeEventListener("drop", keepPage);
		};
	}, [open]);

	const changeDraft = (next: FeedbackDraft) => {
		draftRef.current = next;
		setDraft(next);
		setProblems({});
	};

	const addImages = async (images: readonly Blob[]) => {
		const generation = draftGeneration.current;
		pendingImagesRef.current += 1;
		setPendingImages(pendingImagesRef.current);
		setPendingScreenshots((count) => count + 1);
		const shrunk = await Promise.all(images.map(shrinkScreenshot));
		pendingImagesRef.current -= 1;
		setPendingImages(pendingImagesRef.current);
		setPendingScreenshots((count) => count - 1);
		if (generation !== draftGeneration.current) {
			return;
		}
		// The visitor can type while the images shrink, so this reads the latest draft.
		const added = addScreenshots(draftRef.current.screenshots, shrunk, () => {
			nextScreenshotId.current += 1;
			return `screenshot-${nextScreenshotId.current}`;
		});
		changeDraft({ ...draftRef.current, screenshots: added.screenshots });
		setScreenshotProblem(added.problem);
	};

	const addMarkImage = async (id: string, image: Promise<Blob | null>) => {
		pendingImagesRef.current += 1;
		setPendingImages(pendingImagesRef.current);
		const taken = await imageWithin(image, MARK_CAPTURE_TIMEOUT_MS);
		pendingImagesRef.current -= 1;
		setPendingImages(pendingImagesRef.current);
		// The visitor can remove the mark while its screenshot is taken, so this reads the latest
		// draft and adds the image only to a mark that is still there.
		changeDraft({
			...draftRef.current,
			marks: draftRef.current.marks.map((mark) =>
				mark.id === id ? { ...mark, image: taken } : mark,
			),
		});
	};

	const dropImages = (event: DragEvent<HTMLFormElement>) => {
		// A drop of text into a field stays with the browser.
		if (!carriesFiles(event.dataTransfer)) {
			return;
		}
		// Without this, the browser opens a dropped file in the tab and the draft is gone.
		event.preventDefault();
		void addImages([...event.dataTransfer.files]);
	};

	const pasteImages = (event: ClipboardEvent<HTMLFormElement>) => {
		const images = [...event.clipboardData.files].filter((file) =>
			file.type.startsWith("image/"),
		);
		if (images.length > 0) {
			event.preventDefault();
			void addImages(images);
		}
	};

	const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
		event.preventDefault();
		const found = draftProblems(draft);
		if (Object.keys(found).length > 0) {
			setProblems(found);
			return;
		}
		if (humanToken === null || isSending || pendingImagesRef.current > 0) {
			return;
		}
		setIsSending(true);
		const outcome = await sender.send(
			{
				answers: draftAnswers(draft),
				note: draft.note,
				captures: draftCaptures(draft),
				marks: draftMarks(draft),
				context,
				consoleErrors: [],
				failedRequests: [],
				humanToken,
			},
			draftImages(draft),
		);
		setIsSending(false);
		// A Turnstile token counts once, so the next send needs a new one.
		setHumanToken(null);
		captchaRef.current?.reset();
		if (outcome === "filed") {
			toast.success("Thank you for your feedback.");
			clearDraft();
			onOpenChange(false);
			return;
		}
		toast.error(FAILURE_TOASTS[outcome]);
	};

	const clearDraft = () => {
		draftGeneration.current += 1;
		changeDraft(EMPTY_DRAFT);
		setScreenshotProblem(null);
		setIsDiscarding(false);
		startUrl.current = null;
	};

	const discard = () => {
		clearDraft();
		onOpenChange(false);
		onMarkingChange(false);
		toast("Report discarded.");
	};

	const isStarted = isDraftStarted(draft);

	useEffect(() => {
		if (open || marking) {
			return;
		}
		const markOnM = (event: KeyboardEvent) => {
			// An open dialog, such as the menu of a phone, keeps its keys.
			if (isShortcut(event, "m") && !isDialogOpen()) {
				event.preventDefault();
				onMarkingChange(true);
			}
		};
		window.addEventListener("keydown", markOnM);
		return () => window.removeEventListener("keydown", markOnM);
	}, [open, marking, onMarkingChange]);

	useEffect(() => {
		if (!open || marking || !isStarted || isDiscarding) {
			return;
		}
		// X asks to discard, as it does in feedback mode.
		const askOnX = (event: KeyboardEvent) => {
			if (isShortcut(event, "x")) {
				event.preventDefault();
				setIsDiscarding(true);
			}
		};
		window.addEventListener("keydown", askOnX);
		return () => window.removeEventListener("keydown", askOnX);
	}, [open, marking, isStarted, isDiscarding]);

	// A mode that ends with a discard gives the focus to the Feedback button, as a closed panel does.
	const launcher = useRef<HTMLButtonElement>(null);
	const wasMarking = useRef(marking);
	useEffect(() => {
		if (wasMarking.current && !marking && !open) {
			launcher.current?.focus();
		}
		wasMarking.current = marking;
	}, [marking, open]);

	const startMarking = () => {
		onOpenChange(false);
		onMarkingChange(true);
	};

	return (
		<>
			{marking ? (
				<FeedbackMode
					marks={draft.marks}
					onChange={(marks) => changeDraft({ ...draftRef.current, marks })}
					onDone={() => {
						onMarkingChange(false);
						onOpenChange(true);
					}}
					onCapture={(id, image) => void addMarkImage(id, image)}
					isReportStarted={isStarted}
					onDiscard={discard}
					camera={camera}
					theme={resolvedTheme}
				/>
			) : null}
			{open || marking ? null : (
				<FeedbackLauncher
					ref={launcher}
					isReportStarted={isStarted}
					markCount={draft.marks.length}
					onPress={() =>
						isStarted ? onOpenChange(true) : onMarkingChange(true)
					}
				/>
			)}
			<Sheet
				open={open && !marking}
				onOpenChange={(next) => {
					setIsDiscarding(false);
					onOpenChange(next);
				}}
			>
				<SheetContent
					side="right"
					// Feedback mode takes the focus itself, so a panel that opens it moves none.
					finalFocus={() => launcher.current ?? false}
				>
					<form
						onSubmit={handleSubmit}
						onPaste={pasteImages}
						onDragOver={(event) => {
							if (carriesFiles(event.dataTransfer)) {
								event.preventDefault();
							}
						}}
						onDrop={dropImages}
						onKeyDown={(event) => {
							// An Enter held since the step before does not press the button that took the focus.
							if (
								event.key === "Enter" &&
								event.repeat &&
								event.target instanceof HTMLButtonElement
							) {
								event.preventDefault();
								return;
							}
							// While the footer asks about a discard, the report does not send.
							if (
								event.key === "Enter" &&
								(event.metaKey || event.ctrlKey) &&
								!isDiscarding
							) {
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
									Tell us what you saw. Mark a value on the page to show us
									where. Your answers stay when you close the panel.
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

							<MarkList
								marks={draft.marks}
								onMark={startMarking}
								onChange={(marks) => changeDraft({ ...draft, marks })}
							/>

							<ScreenshotField
								screenshots={draft.screenshots}
								onAdd={(images) => void addImages(images)}
								onChange={(screenshots) => {
									changeDraft({ ...draft, screenshots });
									setScreenshotProblem(null);
								}}
								problem={screenshotProblem}
								isAdding={pendingScreenshots > 0}
							/>

							<Captcha
								ref={captchaRef}
								onToken={acceptToken}
								onTokenLost={() => setHumanToken(null)}
							/>
						</SheetBody>

						{isDiscarding ? (
							// biome-ignore lint/a11y/noStaticElementInteractions: the row only moves the focus of its buttons.
							<div
								className="flex flex-wrap items-center justify-end gap-3 border-t border-border p-6"
								onKeyDown={moveFocusByArrow}
							>
								<DiscardQuestion
									onKeep={() => setIsDiscarding(false)}
									onDiscard={discard}
									className="basis-full"
								/>
							</div>
						) : (
							// biome-ignore lint/a11y/noStaticElementInteractions: the row only moves the focus of its buttons.
							<div
								className="flex items-center gap-4 border-t border-border p-6"
								onKeyDown={moveFocusByArrow}
							>
								{isStarted ? (
									<Button
										ref={discardButton}
										type="button"
										variant="ghost"
										className="btn-tactile -ml-3"
										aria-keyshortcuts="X"
										onClick={() => setIsDiscarding(true)}
									>
										Discard
										<KeyHint>X</KeyHint>
									</Button>
								) : null}
								<Button
									type="submit"
									className="btn-tactile ml-auto"
									aria-keyshortcuts="Meta+Enter Control+Enter"
									disabled={
										isSending || humanToken === null || pendingImages > 0
									}
								>
									{isSending ? "Sending…" : "Send report"}
									<KeyHint>{SUBMIT_KEYS}</KeyHint>
								</Button>
							</div>
						)}
					</form>
				</SheetContent>
			</Sheet>
		</>
	);
}
