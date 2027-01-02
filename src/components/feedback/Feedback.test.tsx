import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { act, fireEvent, render, screen } from "../../test/render";
import { Feedback } from "./Feedback";

/** Holds the state of feedback mode, as the layout does. */
function Page({
	component: Button = Feedback,
	isOpen = false,
}: {
	component?: typeof Feedback;
	isOpen?: boolean;
}) {
	const [marking, setMarking] = useState(false);
	return (
		<Button
			open={isOpen}
			onOpenChange={() => {}}
			marking={marking}
			onMarkingChange={setMarking}
		/>
	);
}

/** Loads the component again, with `panel` in place of the module of the panel. */
async function feedbackWithPanel(panel: () => Promise<object>) {
	vi.resetModules();
	vi.doMock("./FeedbackPanel", panel);
	return (await import("./Feedback")).Feedback;
}

/** A panel that says which of its two states is on. */
const panelModule = {
	FeedbackPanel: ({ open, marking }: { open: boolean; marking: boolean }) => (
		<p role="status">{`open: ${open}, marking: ${marking}`}</p>
	),
};

describe("Feedback", () => {
	beforeEach(() => {
		// React and the log write the failures of these tests to the console.
		vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.doUnmock("./FeedbackPanel");
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
	});

	it("should show the button when nobody asked for the panel", () => {
		const expectedResult = "Feedback";

		render(<Page />);
		const result = screen.getByRole("button");

		expect(result).toHaveAccessibleName(expectedResult);
	});

	it("should start feedback mode when the visitor presses M before the code is there", async () => {
		const Fresh = await feedbackWithPanel(async () => panelModule);
		render(<Page component={Fresh} />);

		const expectedResult = "open: false, marking: true";

		// `act` waits for the code of the panel.
		await act(async () => {
			fireEvent.keyDown(document.body, { key: "m" });
		});
		const result = await screen.findByRole("status");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should keep the button until the panel opens when the page asks for it before the code is there", async () => {
		let arrive = () => {};
		const code = new Promise<object>((resolve) => {
			arrive = () => resolve(panelModule);
		});
		const Fresh = await feedbackWithPanel(() => code);

		const expectedResult = ["Feedback", "open: true, marking: false"];

		await act(async () => {
			render(<Page component={Fresh} isOpen />);
		});
		const waiting = screen.getByRole("button").getAttribute("aria-label");
		await act(async () => arrive());
		const opened = (await screen.findByRole("status")).textContent;
		const result = [waiting, opened];

		expect(result).toEqual(expectedResult);
	});

	it("should load the code again when it failed before the visitor asked for the panel", async () => {
		let isOnline = false;
		const Fresh = await feedbackWithPanel(() =>
			isOnline
				? Promise.resolve(panelModule)
				: Promise.reject(new Error("404")),
		);
		const { loadEveryPage } = await import("../../lib/pages/pageOnDemand");
		await loadEveryPage().catch(() => {});
		isOnline = true;
		render(<Page component={Fresh} />);

		const expectedResult = "open: false, marking: true";

		await act(async () => {
			fireEvent.click(screen.getByRole("button"));
		});
		const result = await screen.findByRole("status");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should keep the button when the code of the panel does not load", async () => {
		const Fresh = await feedbackWithPanel(() =>
			Promise.reject(new Error("404")),
		);

		const expectedResult = "Feedback";

		await act(async () => {
			render(<Page component={Fresh} isOpen />);
		});
		const result = screen.getByRole("button");

		expect(result).toHaveAccessibleName(expectedResult);
	});

	it("should load the document again when the visitor presses the button after the code did not load", async () => {
		const reload = vi.fn();
		vi.stubGlobal("location", { reload });
		const Fresh = await feedbackWithPanel(() =>
			Promise.reject(new Error("404")),
		);
		await act(async () => {
			render(<Page component={Fresh} isOpen />);
		});

		const expectedResult = 1;

		fireEvent.click(screen.getByRole("button"));
		const result = reload.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
