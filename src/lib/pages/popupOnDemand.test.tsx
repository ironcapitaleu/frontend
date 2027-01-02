import { type ComponentProps, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Toaster } from "../../components/ui/sonner";
import { loadToast } from "../../components/ui/sonner/loadToast";
import { act, fireEvent, render, screen } from "../../test/render";
import { type PopupProps, popupOnDemand } from "./popupOnDemand";

// The real function, which a test can replace for one call.
vi.mock("../../components/ui/sonner/loadToast", { spy: true });

function Trigger(props: ComponentProps<"button">) {
	return (
		<button type="button" {...props}>
			Open
		</button>
	);
}

/** A popup that a press opens and a second press closes. It counts the clicks of the press. */
function Popup({ triggerRef }: PopupProps) {
	const [clicks, setClicks] = useState<number | null>(null);
	return (
		<>
			<button
				ref={triggerRef}
				type="button"
				onClick={({ detail }) =>
					setClicks((shown) => (shown === null ? detail : null))
				}
			>
				Open
			</button>
			{clicks !== null && <p role="status">{`clicks: ${clicks}`}</p>}
		</>
	);
}

/** Renders a popup of `kind`. Returns the function that lets its code arrive. */
function renderPopup(kind: "menu" | "listbox" | "dialog") {
	let arrive = () => {};
	const code = new Promise<{ default: typeof Popup }>((resolve) => {
		arrive = () => resolve({ default: Popup });
	});
	const OnDemand = popupOnDemand<object>(Trigger, kind, () => code);
	render(
		<>
			<OnDemand />
			<input aria-label="Search" />
		</>,
	);
	return () => act(async () => arrive());
}

/** Renders a popup whose code is missing. Returns the function that presses its button. */
function renderMissingPopup(
	reload: () => void,
	load: () => Promise<never> = () => Promise.reject(new Error("404")),
) {
	const OnDemand = popupOnDemand<object>(Trigger, "dialog", load, reload);
	render(<OnDemand />);
	return () => act(async () => void fireEvent.click(trigger()));
}

const trigger = () => screen.getByRole("button", { name: "Open" });

describe("popupOnDemand", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should say what the button opens when the code is not there", () => {
		renderPopup("menu");

		const expectedResult = "menu";

		const result = trigger();

		expect(result).toHaveAttribute("aria-haspopup", expectedResult);
	});

	it("should pass the press on when the code arrives", async () => {
		const arrive = renderPopup("dialog");

		const expectedResult = "clicks: 1";

		fireEvent.click(trigger(), { detail: 1 });
		await arrive();
		const result = screen.getByRole("status");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should stay open when the visitor presses twice before the code arrives", async () => {
		const arrive = renderPopup("dialog");

		const expectedResult = "clicks: 1";

		fireEvent.click(trigger(), { detail: 1 });
		fireEvent.click(trigger(), { detail: 2 });
		await arrive();
		const result = screen.queryByRole("status");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should keep the focus on the button when the popup takes its place", async () => {
		const arrive = renderPopup("dialog");

		trigger().focus();
		fireEvent.click(trigger());
		await arrive();
		const expectedResult = trigger();
		const result = document.activeElement;

		expect(result).toBe(expectedResult);
	});

	it("should stay closed and leave the focus when the visitor goes to a field before the code arrives", async () => {
		const arrive = renderPopup("dialog");

		const expectedResult = { popups: 0, focus: "Search" };

		fireEvent.click(trigger());
		screen.getByRole("textbox").focus();
		await arrive();
		const result = {
			popups: screen.queryAllByRole("status").length,
			focus: document.activeElement?.getAttribute("aria-label"),
		};

		expect(result).toEqual(expectedResult);
	});

	it("should open when the visitor comes back to the button after a press on something else", async () => {
		const arrive = renderPopup("dialog");

		const expectedResult = "clicks: 1";

		fireEvent.click(trigger(), { detail: 1 });
		fireEvent.pointerDown(document.body);
		fireEvent.click(trigger(), { detail: 1 });
		await arrive();
		const result = screen.getByRole("status");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should stay closed when the visitor presses something else before the code arrives", async () => {
		const arrive = renderPopup("dialog");

		const expectedResult = 0;

		fireEvent.click(trigger());
		fireEvent.pointerDown(document.body);
		await arrive();
		const result = screen.queryAllByRole("status").length;

		expect(result).toBe(expectedResult);
	});

	it("should offer to load the page again when the code does not load", async () => {
		const reload = vi.fn();
		const press = renderMissingPopup(reload);
		render(<Toaster />);

		const expectedResult = [0, 1];

		await press();
		const button = await screen.findByText("Load the page again");
		const before = reload.mock.calls.length;
		fireEvent.click(button);
		const result = [before, reload.mock.calls.length];

		expect(result).toEqual(expectedResult);
	});

	it("should not load the page again when the visitor moved on before the load failed", async () => {
		const reload = vi.fn();
		vi.mocked(loadToast).mockResolvedValueOnce(null);
		let fail = () => {};
		const code = new Promise<never>((_, reject) => {
			fail = () => reject(new Error("404"));
		});
		const press = renderMissingPopup(reload, () => code);

		const expectedResult = 0;

		await press();
		fireEvent.pointerDown(document.body);
		await act(async () => fail());
		const result = reload.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it.each([
		["online", true, 1],
		["offline", false, 0],
	])(
		"should load the page again only online when the toast does not load and the browser is %s",
		async (_, isOnline, count) => {
			const reload = vi.fn();
			vi.mocked(loadToast).mockResolvedValueOnce(null);
			vi.spyOn(navigator, "onLine", "get").mockReturnValue(isOnline);
			const press = renderMissingPopup(reload);

			const expectedResult = count;

			await press();
			const result = reload.mock.calls.length;

			expect(result).toBe(expectedResult);
		},
	);

	it.each([
		["open", "menu", "ArrowDown", {}, 1],
		["open", "listbox", "ArrowDown", {}, 1],
		["stay closed", "dialog", "ArrowDown", {}, 0],
		["open", "listbox", "F", {}, 1],
		["stay closed", "listbox", "f", { ctrlKey: true }, 0],
		["stay closed", "listbox", "Tab", {}, 0],
		["stay closed", "menu", "F", {}, 0],
		["stay closed", "dialog", "F", {}, 0],
	] as const)(
		"should %s when the button opens a %s and the visitor presses %s with %o",
		async (_, kind, key, modifiers, openCount) => {
			const arrive = renderPopup(kind);

			const expectedResult = openCount;

			fireEvent.keyDown(trigger(), { key, ...modifiers });
			await arrive();
			const result = screen.queryAllByRole("status").length;

			expect(result).toBe(expectedResult);
		},
	);

	it("should load the code again when the first load fails", async () => {
		let loads = 0;
		const OnDemand = popupOnDemand<object>(Trigger, "dialog", async () => {
			loads += 1;
			if (loads === 1) throw new Error("offline");
			return { default: Popup };
		});
		render(<OnDemand />);

		const expectedResult = "clicks: 1";

		await act(async () => {
			fireEvent.click(trigger(), { detail: 1 });
		});
		await act(async () => {
			fireEvent.click(trigger(), { detail: 1 });
		});
		const result = screen.getByRole("status");

		expect(result).toHaveTextContent(expectedResult);
	});
});
