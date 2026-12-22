import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
	isDialogOpen,
	isField,
	isShortcut,
	PREVIEW_KEY,
	SUBMIT_KEYS,
} from "@/lib/feedback/keys";
import {
	type Area,
	captureMark,
	cropRoot,
	type MarkCamera,
} from "@/lib/feedback/markCapture";
import {
	areaOfWholeValues,
	areaValue,
	currentPage,
	type DraftMark,
	givenName,
	dragArea,
	MIN_DRAG,
	markPlace,
	markSeen,
	markTarget,
	markTitle,
	markValue,
	readAreaMark,
	readMark,
} from "@/lib/feedback/marks";
import {
	FEEDBACK_QUESTIONS,
	type FeedbackKind,
	MARK_QUESTION,
} from "@/lib/feedback/questionnaire";
import { MAX_MARK_TEXT_LENGTH, MAX_MARKS } from "@/lib/feedback/report";
import type { ResolvedTheme } from "@/lib/theme/theme";
import { cn } from "@/lib/utils";

import { moveFocusByArrow } from "./arrowKeys";
import { composerPlace, GAP } from "./composerPlace";
import { DiscardQuestion } from "./DiscardQuestion";
import { KeyHint } from "./KeyHint";
import { KindPicker } from "./KindPicker";
import { NameField } from "./NameField";

/** The props of {@link FeedbackMode}. */
export interface FeedbackModeProps {
	/** The marks of the draft, in the order the visitor made them. */
	marks: readonly DraftMark[];
	/** Called with the new list when the visitor saves or removes a mark. */
	onChange: (marks: readonly DraftMark[]) => void;
	/** Called when the visitor presses "Open summary". */
	onDone: () => void;
	/** Called when the visitor leaves the paused mode. The draft keeps its marks. */
	onExit: () => void;
	/** Whether the report holds anything to discard, such as a mark or a note in the panel. */
	isReportStarted: boolean;
	/** Called when the visitor discards the report and confirms it. */
	onDiscard: () => void;
	/**
	 * Called when a new mark joins the draft, with its screenshot still on the way. The screenshot
	 * starts with the click, so it shows the page as the visitor saw it.
	 */
	onCapture: (id: string, image: Promise<Blob | null>) => void;
	/** The theme the page shows, from the theme context. Each new mark records it. */
	theme: ResolvedTheme;
	/** Takes the screenshot of a new mark. Defaults to {@link captureMark}. */
	camera?: MarkCamera;
}

/** Counts the marks of the page visit, so each mark gets its own ID across sessions of the mode. */
let markCount = 0;

/** The mark that the composer edits. A new mark joins the draft once its note is saved. */
interface Editing {
	readonly mark: DraftMark;
	/** The place of the mark in the report, from 1. */
	readonly number: number;
	readonly element: Element;
	readonly isNew: boolean;
	/** The screenshot of a new mark, taken at the click, or `null` for a saved mark. */
	readonly image: Promise<Blob | null> | null;
	/** How far the page was scrolled when the composer opened. The composer stays at that place. */
	readonly openedAt: { readonly x: number; readonly y: number };
}

/** The width below which the composer docks above the bar, as on a phone. */
const DOCKED_BELOW = 640;
/** The height of the composer before it is measured, in pixels. */
const COMPOSER_HEIGHT = 260;
/** The room the bar takes at the bottom of the screen before it is measured, in pixels. */
const BAR_ROOM = 76;
/**
 * The events, other than pointermove, that the page does not see during an area drag. `move`
 * keeps pointermove from the page.
 */
const KEPT_FROM_PAGE = [
	"mousemove",
	"pointerover",
	"pointerout",
	"mouseover",
	"mouseout",
] as const;
/** How far an outline sits inside its area, in CSS pixels, at most. */
export const OUTLINE_INSET = 5;

/**
 * Feedback mode: the visitor clicks a value on the page to mark it, or drags across an area with
 * a mouse, and writes a note about it in a composer next to it. The composer also names the mark
 * and takes its kind, and both are optional. A move of the pointer draws
 * nothing. While the visitor holds ⌘ or Ctrl, a dashed outline shows what a click marks. A key
 * held in the note shows nothing. While the mode is on, a click on
 * the page marks and does nothing else, so a link or a tab does not take the visitor away. A bar at the bottom counts the marks
 * and opens the report, but not while a changed note is open. Escape closes the composer,
 * or first shows a changed note that is off the screen. A second Escape pauses the mode:
 * the page works as usual, for example to open another tab, and the marks keep their outlines
 * until the visitor resumes marking with the button or the M key. Exit, or Escape once more, leaves
 * a paused mode and keeps the marks. Discard in the bar asks first,
 * and the page takes no marks while it asks. While no note is open, X presses
 * Discard, Enter confirms it, and Enter without that question presses "Open summary". The left and right arrow
 * keys move between the buttons of a row, and a closed note gives the focus back to the bar.
 */
export function FeedbackMode({
	marks,
	onChange,
	onDone,
	onExit,
	isReportStarted,
	onDiscard,
	onCapture,
	theme,
	camera = captureMark,
}: FeedbackModeProps) {
	const [hovered, setHovered] = useState<Element | null>(null);
	const [editing, setEditing] = useState<Editing | null>(null);
	const [dragged, setDragged] = useState<Area | null>(null);
	const [note, setNote] = useState("");
	const [name, setName] = useState("");
	const [kind, setKind] = useState<FeedbackKind | null>(null);
	const [paused, setPaused] = useState(false);
	const [isDiscarding, setIsDiscarding] = useState(false);
	// Counts the clicks that found the report full, so the bar shakes again at each one.
	const [refusals, setRefusals] = useState(0);
	// While paused or asking about a discard, the page works as usual and takes no marks.
	const isIdle = paused || isDiscarding;
	// A kept report gives the focus back to Discard, so a keyboard visitor stays where they were.
	const discardButton = useRef<HTMLButtonElement>(null);
	const wasDiscarding = useRef(false);
	useEffect(() => {
		if (wasDiscarding.current && !isDiscarding) {
			discardButton.current?.focus();
			// The bar mounts again, and its text shakes only at a new refusal.
			setRefusals(0);
		}
		wasDiscarding.current = isDiscarding;
	}, [isDiscarding]);
	// The mode starts with focus on its bar, so a keyboard visitor reaches its buttons at once.
	// The focus is on "Open summary", the button that Enter presses from the page too.
	const doneButton = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		doneButton.current?.focus();
	}, []);
	const pause = useCallback(() => {
		setPaused(true);
		setHovered(null);
		setDragged(null);
	}, []);
	const [, setLayoutTick] = useState(0);
	// The page elements of the saved marks, by ID. They stay out of the draft, which a report sends.
	const elements = useRef(new Map<string, Element>());
	const noteField = useRef<HTMLTextAreaElement>(null);
	const latest = useRef({
		marks,
		editing,
		note,
		name,
		kind,
		onDone,
		elementOf: (_mark: DraftMark): Element | null => null,
		camera,
		theme,
	});
	/** Leads back to a changed note, so no other action loses it. Returns whether there is one. */
	const keepsNote = useCallback(() => {
		const {
			editing: open,
			note: typed,
			name: named,
			kind: picked,
		} = latest.current;
		if (
			open === null ||
			(typed.trim() === open.mark.note &&
				givenName(named, open.mark, open.number) === open.mark.name &&
				picked === open.mark.kind)
		) {
			return false;
		}
		if (isOffScreen(noteField.current)) {
			noteField.current?.scrollIntoView({ block: "center" });
		}
		noteField.current?.focus();
		return true;
	}, []);

	useEffect(() => {
		if (isIdle) {
			return;
		}
		document.documentElement.dataset.feedbackMode = "";
		return () => {
			delete document.documentElement.dataset.feedbackMode;
		};
	}, [isIdle]);

	const isNoteOpen = editing !== null;
	// A closed note gives the focus back to the bar, so the next key works without a click.
	const wasNoteOpen = useRef(false);
	useEffect(() => {
		if (wasNoteOpen.current && !isNoteOpen) {
			doneButton.current?.focus();
			setRefusals(0);
		}
		wasNoteOpen.current = isNoteOpen;
	}, [isNoteOpen]);
	useEffect(() => {
		// An open note and the discard question have keys of their own.
		if (isDiscarding || isNoteOpen) {
			return;
		}
		const pressBar = (event: KeyboardEvent) => {
			// A paused mode lets the page open a dialog, which keeps its keys.
			if (isDialogOpen()) {
				return;
			}
			if (isShortcut(event, "m") && paused) {
				event.preventDefault();
				setPaused(false);
			} else if (isShortcut(event, "Escape") && paused) {
				event.preventDefault();
				onExit();
			} else if (isShortcut(event, "x") && isReportStarted) {
				event.preventDefault();
				setIsDiscarding(true);
			} else if (isShortcut(event, "Enter")) {
				event.preventDefault();
				onDone();
			}
		};
		window.addEventListener("keydown", pressBar);
		return () => window.removeEventListener("keydown", pressBar);
	}, [paused, isDiscarding, isNoteOpen, isReportStarted, onDone, onExit]);

	useEffect(() => {
		// The outlines sit on the page and scroll with it. This moves the outline of an element in a
		// box that scrolls on its own, such as a wide table, and each outline after a resize.
		let frame = 0;
		const relayout = () => {
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => setLayoutTick((tick) => tick + 1));
		};
		window.addEventListener("scroll", relayout, true);
		window.addEventListener("resize", relayout);
		return () => {
			cancelAnimationFrame(frame);
			window.removeEventListener("scroll", relayout, true);
			window.removeEventListener("resize", relayout);
		};
	}, []);

	useEffect(() => {
		// A paused mode leaves the page to the visitor.
		if (isIdle) {
			return;
		}
		// A click marks with or without the key.
		let pointer: { x: number; y: number } | null = null;
		const preview = (isOn: boolean) => {
			const target =
				isOn && pointer !== null
					? pageElement(document.elementFromPoint(pointer.x, pointer.y))
					: null;
			setHovered(target === null ? null : markTarget(target));
		};
		const hover = (event: PointerEvent) => {
			pointer = { x: event.clientX, y: event.clientY };
			preview(event.metaKey || event.ctrlKey);
		};
		const previewKey = (event: KeyboardEvent) => {
			if (event.key !== "Meta" && event.key !== "Control") {
				return;
			}
			// A key held for a shortcut in a field, such as ⌘Enter in the note, previews nothing.
			preview((event.metaKey || event.ctrlKey) && !isField(event.target));
		};
		const endPreview = () => preview(false);
		// The page gets no press while the mode is on: a press marks, and opens nothing.
		const block = (event: Event) => {
			if (pageElement(event.target) === null) {
				return;
			}
			event.preventDefault();
			event.stopPropagation();
		};
		// A drag with a mouse or a pen marks an area. A finger drag scrolls the page, as always.
		let drag: { from: { x: number; y: number }; start: Element } | null = null;
		let area: Area | null = null;
		let afterPress = false;
		// Escape during an area drag leaves the page without the pointer moves it missed, so the
		// release after it sends them.
		let missedPointer = false;
		let lastOver: Element | null = null;
		const press = (event: PointerEvent) => {
			const target = pageElement(event.target);
			block(event);
			afterPress = false;
			missedPointer = false;
			drag =
				target === null || event.pointerType === "touch" || event.button !== 0
					? null
					: { from: { x: event.clientX, y: event.clientY }, start: target };
		};
		const move = (event: PointerEvent) => {
			if (drag === null) {
				hover(event);
				return;
			}
			const next = dragArea(drag.from, pointInWindow(event));
			if (
				area !== null ||
				next.right - next.left >= MIN_DRAG ||
				next.bottom - next.top >= MIN_DRAG
			) {
				if (area === null) {
					holdPointer(event);
				}
				area = next;
				// The dashed box follows the pointer. The area grows over whole values at the release.
				setDragged(next);
			}
			keepFromPage(event);
		};
		// While an area drag lasts, the page sees no pointer move. A chart would otherwise draw
		// its hover band, its tooltip and its bars again under the drag. Outside a drag, it notes
		// the element under the pointer, so the release can tell that element the pointer left.
		const keepFromPage = (event: Event) => {
			if (area !== null) {
				event.stopPropagation();
			} else if (
				event.type === "pointerover" &&
				event.target instanceof Element
			) {
				lastOver = event.target;
			}
		};
		// The page missed the pointer leaving and entering during an area drag. At the release it
		// gets them, so a chart the pointer left drops its hover state.
		const showPointer = (event: PointerEvent) => {
			const now = document.elementFromPoint(event.clientX, event.clientY);
			const before = lastOver;
			lastOver = now;
			if (before === null || before === now || !before.isConnected) {
				return;
			}
			const at = {
				bubbles: true,
				clientX: event.clientX,
				clientY: event.clientY,
			};
			before.dispatchEvent(
				new PointerEvent("pointerout", { ...at, relatedTarget: now }),
			);
			before.dispatchEvent(
				new MouseEvent("mouseout", { ...at, relatedTarget: now }),
			);
			// A release outside the window has no element under it.
			if (now === null) {
				return;
			}
			now.dispatchEvent(
				new PointerEvent("pointerover", { ...at, relatedTarget: before }),
			);
			now.dispatchEvent(
				new MouseEvent("mouseover", { ...at, relatedTarget: before }),
			);
		};
		// An area drag holds the pointer, so no element of the page takes the hover style.
		const holdPointer = (event: PointerEvent) => {
			setHovered(null);
			try {
				document.documentElement.setPointerCapture(event.pointerId);
			} catch {
				// A pointer the browser no longer tracks cannot be held. The drag goes on.
			}
		};
		// A chart that drew its bar again took the pressed shape out of the page. The shape under
		// the pointer is the bar as it is now.
		const liveStart = (start: Element, event: PointerEvent) =>
			start.isConnected
				? start
				: (pageElement(
						document.elementFromPoint(event.clientX, event.clientY),
					) ?? start);
		// The area can grow past the element that held the drag, so the mark keeps the element that
		// holds the grown area.
		const grownRoot = (start: Element, dragged: Area) =>
			cropRoot(start, areaOfWholeValues(cropRoot(start, dragged), dragged));
		const cancel = () => {
			drag = null;
			area = null;
			setDragged(null);
		};
		const release = (event: PointerEvent) => {
			const done = drag === null ? null : { ...drag, area };
			cancel();
			if (done === null) {
				if (missedPointer) {
					missedPointer = false;
					showPointer(event);
				}
				return;
			}
			// A chart can draw its bar again between the press and the release, and the browser
			// then sends no click. So a press with a mouse or a pen marks at its release, and the
			// click after it marks nothing.
			afterPress = true;
			const start = liveStart(done.start, event);
			if (done.area === null) {
				markValueAt(start);
				return;
			}
			showPointer(event);
			if (keepsNote()) {
				return;
			}
			if (latest.current.marks.length >= MAX_MARKS) {
				refuse();
				return;
			}
			const element = grownRoot(start, done.area);
			markCount += 1;
			const mark = readAreaMark(
				element,
				done.area,
				`mark-${Date.now()}-${markCount}`,
				seenNow(),
			);
			open({
				mark,
				number: latest.current.marks.length + 1,
				element,
				isNew: true,
				image: latest.current.camera(element, markPlace(mark, element)),
				openedAt: pageScroll(),
			});
		};
		const open = (next: Editing) => {
			setEditing(next);
			setNote(next.mark.note);
			setName(markTitle(next.mark, next.number));
			setKind(next.mark.kind);
		};
		const seenNow = () =>
			markSeen(
				latest.current.theme,
				window.innerWidth,
				window.innerHeight,
				new Date(),
			);
		const refuse = () => setRefusals((count) => count + 1);
		const mark = (event: MouseEvent) => {
			const target = pageElement(event.target);
			if (target === null) {
				return;
			}
			block(event);
			if (afterPress) {
				afterPress = false;
				return;
			}
			markValueAt(target);
		};
		const markValueAt = (target: Element) => {
			// A changed note is not lost to a second mark: the visitor saves or cancels it first.
			if (keepsNote()) {
				return;
			}
			const element = markTarget(target);
			const { marks: current } = latest.current;
			const saved = current.find(
				(other) =>
					other.area === null && latest.current.elementOf(other) === element,
			);
			if (saved !== undefined) {
				open({
					mark: saved,
					number: current.indexOf(saved) + 1,
					element,
					isNew: false,
					image: null,
					openedAt: pageScroll(),
				});
				return;
			}
			if (current.length >= MAX_MARKS) {
				refuse();
				return;
			}
			markCount += 1;
			open({
				mark: readMark(element, `mark-${Date.now()}-${markCount}`, seenNow()),
				number: current.length + 1,
				element,
				isNew: true,
				image: latest.current.camera(element),
				openedAt: pageScroll(),
			});
		};
		const closeOnEscape = (event: KeyboardEvent) => {
			if (event.key !== "Escape") {
				return;
			}
			event.stopPropagation();
			if (drag !== null) {
				// Escape ends a drag and marks nothing, not even with the click after the release.
				missedPointer = area !== null;
				cancel();
				afterPress = true;
			} else if (latest.current.editing === null) {
				pause();
			} else if (!(isOffScreen(noteField.current) && keepsNote())) {
				// The visitor does not see a note off the screen, so the first Escape shows it.
				setEditing(null);
			}
		};
		window.addEventListener("pointermove", move, true);
		for (const type of KEPT_FROM_PAGE) {
			window.addEventListener(type, keepFromPage, true);
		}
		window.addEventListener("pointerdown", press, true);
		window.addEventListener("pointerup", release, true);
		window.addEventListener("pointercancel", cancel, true);
		window.addEventListener("contextmenu", block, true);
		window.addEventListener("mousedown", block, true);
		window.addEventListener("auxclick", block, true);
		window.addEventListener("click", mark, true);
		window.addEventListener("keydown", closeOnEscape, true);
		window.addEventListener("keydown", previewKey, true);
		window.addEventListener("keyup", previewKey, true);
		window.addEventListener("blur", endPreview);
		return () => {
			window.removeEventListener("keydown", previewKey, true);
			window.removeEventListener("keyup", previewKey, true);
			window.removeEventListener("blur", endPreview);
			window.removeEventListener("pointermove", move, true);
			for (const type of KEPT_FROM_PAGE) {
				window.removeEventListener(type, keepFromPage, true);
			}
			window.removeEventListener("pointerdown", press, true);
			window.removeEventListener("pointerup", release, true);
			window.removeEventListener("pointercancel", cancel, true);
			window.removeEventListener("contextmenu", block, true);
			window.removeEventListener("mousedown", block, true);
			window.removeEventListener("auxclick", block, true);
			window.removeEventListener("click", mark, true);
			window.removeEventListener("keydown", closeOnEscape, true);
		};
	}, [isIdle, pause, keepsNote]);

	const save = () => {
		if (editing === null || note.trim() === "") {
			return;
		}
		const saved = {
			...editing.mark,
			note: note.trim(),
			name: givenName(name, editing.mark, editing.number),
			kind,
		};
		elements.current.set(saved.id, editing.element);
		onChange(
			editing.isNew
				? [...marks, saved]
				: marks.map((other) => (other.id === saved.id ? saved : other)),
		);
		if (editing.image !== null) {
			onCapture(saved.id, editing.image);
		}
		setEditing(null);
	};

	const remove = () => {
		if (editing !== null && !editing.isNew) {
			elements.current.delete(editing.mark.id);
			onChange(marks.filter((other) => other.id !== editing.mark.id));
		}
		setEditing(null);
	};

	// A mark made before the mode last closed is found again by its selector, on its own page. The
	// element must still show the value of the mark, so a selector that matches another element
	// draws no outline.
	const elementOf = (mark: DraftMark): Element | null => {
		// An element that stays across pages, such as the frame of the page, must not carry the
		// outline of a mark to another page.
		if (mark.page !== currentPage()) {
			return null;
		}
		const known = elements.current.get(mark.id);
		if (known?.isConnected) {
			return known;
		}
		const candidate = document.querySelector(mark.selector);
		const found =
			candidate !== null && valueAt(mark, candidate) === mark.value
				? candidate
				: null;
		if (found !== null) {
			elements.current.set(mark.id, found);
		}
		return found;
	};

	useLayoutEffect(() => {
		latest.current = {
			marks,
			editing,
			note,
			name,
			kind,
			onDone,
			elementOf,
			camera,
			theme,
		};
	});

	const isDocked = window.innerWidth < DOCKED_BELOW;
	// The composer and the bar grow with the font size and the bar wraps on a phone, so the
	// composer is placed by their measured sizes.
	const composer = useRef<HTMLDivElement>(null);
	const bar = useRef<HTMLElement>(null);
	const [sizes, setSizes] = useState({
		composerHeight: COMPOSER_HEIGHT,
		barRoom: BAR_ROOM,
	});
	useLayoutEffect(() => {
		// The composer is placed by its height with the note field at its tallest, so a note
		// that grows while the visitor types does not move the box.
		const composerHeight =
			fullHeight(composer.current, noteField.current) ?? sizes.composerHeight;
		const barTop = bar.current?.getBoundingClientRect().top;
		const barRoom =
			barTop === undefined ? sizes.barRoom : window.innerHeight - barTop + GAP;
		if (composerHeight !== sizes.composerHeight || barRoom !== sizes.barRoom) {
			setSizes({ composerHeight, barRoom });
		}
	});
	const markedElements = new Set(
		marks.filter((mark) => mark.area === null).map(elementOf),
	);

	return createPortal(
		<>
			<div
				data-feedback-ui=""
				aria-hidden="true"
				// An outline of a cell that a wide table scrolled away sits right of the screen. The clip
				// keeps the page as wide as it is.
				className="pointer-events-none absolute top-0 left-0 w-full overflow-x-clip"
			>
				{dragged !== null ? (
					<Outline area={dragged} dashed />
				) : hovered !== null &&
					!markedElements.has(hovered) &&
					hovered !== editing?.element ? (
					<Outline area={hovered.getBoundingClientRect()} dashed />
				) : null}
				{marks.map((mark, index) => {
					const element = elementOf(mark);
					return element !== null ? (
						<Outline
							key={mark.id}
							area={markPlace(mark, element)}
							number={index + 1}
						/>
					) : null;
				})}
				{editing?.isNew ? (
					<Outline
						area={markPlace(editing.mark, editing.element)}
						number={editing.number}
					/>
				) : null}
			</div>

			{editing === null ? null : (
				// The part of the page that was on the screen when the composer opened. The composer sits
				// in it and scrolls with the page. On a phone it docks above the bar and stays there.
				<div
					data-feedback-ui=""
					className={cn(
						"pointer-events-none z-50",
						isDocked ? "fixed inset-0" : "absolute w-0",
					)}
					style={
						isDocked
							? undefined
							: {
									left: editing.openedAt.x,
									top: editing.openedAt.y,
									height: window.innerHeight,
								}
					}
				>
					<div
						data-feedback-ui=""
						role="dialog"
						aria-label={`Mark ${editing.number}`}
						onKeyDown={(event) => {
							if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
								event.preventDefault();
								save();
							}
						}}
						className="pointer-events-auto absolute flex flex-col gap-3.5 rounded-lg border border-border bg-popover p-4 text-popover-foreground shadow-lg"
						ref={composer}
						style={composerPlace(
							areaAt(
								markPlace(editing.mark, editing.element),
								editing.openedAt,
							),
							{
								screen: {
									// Without the scrollbar, so the composer never makes the page wider.
									width: document.documentElement.clientWidth,
									height: window.innerHeight,
								},
								...sizes,
								isDocked,
							},
						)}
					>
						<NameField
							label="Name of the mark"
							name={name}
							defaultName={markTitle(
								{ ...editing.mark, name: "" },
								editing.number,
							)}
							onChange={setName}
							onDone={() => noteField.current?.focus()}
						/>
						<KindPicker
							kind={kind}
							onChange={(picked) => {
								setKind(picked);
								noteField.current?.focus();
							}}
						/>
						<Textarea
							// The composer opens on a click, so the visitor can type at once.
							autoFocus
							ref={noteField}
							rows={3}
							aria-label={MARK_QUESTION}
							placeholder={
								kind === null
									? MARK_QUESTION
									: FEEDBACK_QUESTIONS[kind].noteHint
							}
							maxLength={MAX_MARK_TEXT_LENGTH}
							value={note}
							onChange={(event) => setNote(event.target.value)}
							className="max-h-32 resize-none overflow-y-auto"
						/>
						{/* biome-ignore lint/a11y/noStaticElementInteractions: the row only moves the focus of its buttons. */}
						<div
							className="flex items-center gap-2"
							onKeyDown={moveFocusByArrow}
						>
							<Button
								type="button"
								variant="ghost"
								className="btn-tactile"
								aria-keyshortcuts={editing.isNew ? "Escape" : undefined}
								onClick={remove}
							>
								{editing.isNew ? "Cancel" : "Remove"}
								{editing.isNew ? <KeyHint>Esc</KeyHint> : null}
							</Button>
							<Button
								type="button"
								className="btn-tactile ml-auto"
								aria-keyshortcuts="Meta+Enter Control+Enter"
								disabled={note.trim() === ""}
								onClick={save}
							>
								Save
								<KeyHint>{SUBMIT_KEYS}</KeyHint>
							</Button>
						</div>
					</div>
				</div>
			)}

			<section
				ref={bar}
				data-feedback-ui=""
				onKeyDown={(event) => {
					// The Enter of ⌘Enter that saved a note can still be held when the bar takes the
					// focus. Without this, it opens the report too.
					if (
						event.key === "Enter" &&
						(event.repeat || event.metaKey || event.ctrlKey)
					) {
						event.preventDefault();
					}
					moveFocusByArrow(event);
				}}
				aria-label="Feedback mode"
				className={cn(
					"fixed inset-x-3 bottom-4 z-50 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-popover py-2 pr-2 pl-4 text-popover-foreground shadow-lg sm:inset-x-auto sm:left-1/2 sm:w-max sm:max-w-[calc(100vw-1.5rem)] sm:-translate-x-1/2 sm:gap-4",
					// The paused bar holds four buttons, so they sit closer on a narrow window.
					paused &&
						!isDiscarding &&
						"gap-x-1 gap-y-1 pl-3 sm:gap-x-1 sm:pl-4 md:gap-x-2 lg:gap-x-4",
				)}
			>
				{isDiscarding ? (
					<>
						<span
							aria-hidden="true"
							className="size-2 flex-none rounded-full border border-foreground"
						/>
						<DiscardQuestion
							onKeep={() => setIsDiscarding(false)}
							onDiscard={onDiscard}
							className="min-w-0 flex-1 max-sm:basis-[calc(100%-1.25rem)]"
						/>
					</>
				) : (
					<>
						<span
							aria-hidden="true"
							className={cn(
								"size-2 flex-none rounded-full border border-foreground",
								!isIdle && "bg-foreground",
							)}
						/>
						<span
							className={cn(
								"min-w-0 flex-1 text-sm",
								!paused && "max-sm:basis-[calc(100%-1.25rem)]",
							)}
							aria-live="polite"
						>
							<span
								// A new key starts the shake again at each refused click.
								key={refusals}
								className={cn(
									"inline-block",
									refusals > 0 && "animate-shake-invalid",
								)}
							>
								{paused ? (
									<>
										Paused
										<span className="max-lg:hidden">
											. Use the page as usual.
										</span>
									</>
								) : editing !== null ? (
									editing.isNew ? (
										"Save or cancel the note first."
									) : (
										"Save the note or remove the mark first."
									)
								) : marks.length >= MAX_MARKS ? (
									"Your summary is full. Choose Open summary to send it."
								) : isDocked ? (
									"Tap a value"
								) : (
									`Click a value or drag a box. Hold ${PREVIEW_KEY} to see what a click marks.`
								)}
							</span>
						</span>
						{marks.length === 0 ? null : (
							<span className="font-monospace text-xs whitespace-nowrap text-muted-foreground">
								{marks.length >= MAX_MARKS
									? `${marks.length} of ${MAX_MARKS} marks`
									: marks.length === 1
										? "1 mark"
										: `${marks.length} marks`}
							</span>
						)}
						{/* On a phone the four buttons of a paused bar start a line of their own. */}
						{paused && isReportStarted ? (
							<span aria-hidden="true" className="basis-full sm:hidden" />
						) : null}
						{isReportStarted ? (
							<Button
								type="button"
								ref={discardButton}
								variant="ghost"
								className={cn("btn-tactile", paused && "max-sm:px-1.5")}
								aria-keyshortcuts="X"
								disabled={editing !== null}
								onClick={() => setIsDiscarding(true)}
							>
								Discard
								<KeyHint>X</KeyHint>
							</Button>
						) : null}
						{/* Exit comes first, so a second click on Pause does not land on it. */}
						{paused ? (
							<Button
								type="button"
								variant="ghost"
								className="btn-tactile max-sm:min-w-11 max-sm:px-1.5"
								aria-keyshortcuts="Escape"
								onClick={onExit}
							>
								Exit
								<KeyHint>Esc</KeyHint>
							</Button>
						) : null}
						{paused ? (
							<Button
								type="button"
								variant="ghost"
								className="btn-tactile max-sm:min-w-11 max-sm:px-1.5"
								aria-keyshortcuts="M"
								onClick={() => setPaused(false)}
							>
								<span>
									Resume<span className="max-lg:hidden"> marking</span>
								</span>
								<KeyHint>M</KeyHint>
							</Button>
						) : (
							<Button
								type="button"
								variant="ghost"
								className="btn-tactile"
								aria-keyshortcuts="Escape"
								disabled={editing !== null}
								onClick={pause}
							>
								Pause
								<KeyHint>Esc</KeyHint>
							</Button>
						)}
						<Button
							ref={doneButton}
							type="button"
							className="btn-tactile"
							aria-keyshortcuts="Enter"
							onClick={() => {
								if (keepsNote()) {
									setRefusals((count) => count + 1);
									return;
								}
								onDone();
							}}
						>
							Open summary
							<KeyHint>Enter</KeyHint>
						</Button>
					</>
				)}
			</section>
		</>,
		document.body,
	);
}

/** Whether an element sits above or below the part of the page that the window shows. */
function isOffScreen(element: Element | null): boolean {
	if (element === null) {
		return false;
	}
	const { top, bottom } = element.getBoundingClientRect();
	return bottom < 0 || top > window.innerHeight;
}

/** The pointer, or the nearest point of the window when a drag leaves it. */
function pointInWindow(event: PointerEvent): { x: number; y: number } {
	return {
		x: Math.min(Math.max(event.clientX, 0), window.innerWidth),
		y: Math.min(Math.max(event.clientY, 0), window.innerHeight),
	};
}

/** How far the page is scrolled, in CSS pixels. */
function pageScroll(): { x: number; y: number } {
	return { x: window.scrollX, y: window.scrollY };
}

/** An area of the screen as it sat when the page was scrolled to `then`. */
function areaAt(area: Area, then: { x: number; y: number }): Area {
	const now = pageScroll();
	return {
		left: area.left + now.x - then.x,
		top: area.top + now.y - then.y,
		right: area.right + now.x - then.x,
		bottom: area.bottom + now.y - then.y,
	};
}

/**
 * The outline of a mark, or of the element under the pointer or a drag when `dashed`. It sits on the
 * page, so it scrolls with the element.
 */
function Outline({
	area,
	number,
	dashed = false,
}: {
	area: Area;
	number?: number;
	dashed?: boolean;
}) {
	const rect = {
		left: area.left,
		top: area.top,
		width: area.right - area.left,
		height: area.bottom - area.top,
	};
	// The outline sits inside its element, so two marks in rows next to each other keep a gap.
	const inset = Math.min(OUTLINE_INSET, rect.height / 4);
	const scroll = pageScroll();
	return (
		<div
			className={`absolute z-40 rounded-sm ${dashed ? "outline-1 outline-dashed outline-muted-foreground" : "outline-2 outline-solid outline-foreground"}`}
			style={{
				left: rect.left + inset + scroll.x,
				top: rect.top + inset + scroll.y,
				width: Math.max(rect.width - 2 * inset, 0),
				height: Math.max(rect.height - 2 * inset, 0),
			}}
		>
			{number === undefined ? null : (
				// The number sits on the left edge, where a right-aligned value leaves room.
				<span className="absolute top-1/2 left-0 grid h-[18px] min-w-[18px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-sm bg-foreground px-1 font-monospace text-[11px] leading-none text-background ring-2 ring-background">
					{number}
				</span>
			)}
		</div>
	);
}

/** The height of the composer with its note field at the field's largest height, or `null` before it renders. */
function fullHeight(
	composer: HTMLElement | null,
	field: HTMLTextAreaElement | null,
): number | null {
	if (composer === null || field === null) {
		return null;
	}
	const fieldMax = Number.parseFloat(getComputedStyle(field).maxHeight);
	const growth = Number.isNaN(fieldMax) ? 0 : fieldMax - field.offsetHeight;
	return composer.offsetHeight + Math.max(growth, 0);
}

/** The value a mark holds when its element is the given one. */
function valueAt(mark: DraftMark, element: Element): string {
	return mark.area === null
		? markValue(element)
		: areaValue(element, markPlace(mark, element));
}

/** The page element an event lands on, or `null` when it lands on the feedback controls. */
function pageElement(target: EventTarget | null): Element | null {
	if (!(target instanceof Element)) {
		return null;
	}
	return target.closest("[data-feedback-ui]") === null ? target : null;
}
