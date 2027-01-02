import { type ComponentProps, useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { act, fireEvent, render, screen } from "../../test/render";
import { type PopupProps, popupOnDemand } from "./popupOnDemand";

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
function renderPopup(kind: "menu" | "dialog") {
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

const trigger = () => screen.getByRole("button", { name: "Open" });

describe("popupOnDemand", () => {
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

	it("should load the document again when the code fails a second time", async () => {
		const reload = vi.fn();
		const OnDemand = popupOnDemand<object>(
			Trigger,
			"dialog",
			() => Promise.reject(new Error("404")),
			reload,
		);
		render(<OnDemand />);
		const press = () => act(async () => void fireEvent.click(trigger()));

		const expectedResult = [0, 1];

		await press();
		const first = reload.mock.calls.length;
		await press();
		const result = [first, reload.mock.calls.length];

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["menu", 1],
		["dialog", 0],
	] as const)(
		"should open only a menu when the visitor presses an arrow key on a %s",
		async (kind, openCount) => {
			const arrive = renderPopup(kind);

			const expectedResult = openCount;

			fireEvent.keyDown(trigger(), { key: "ArrowDown" });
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
