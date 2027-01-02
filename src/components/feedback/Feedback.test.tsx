import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { act, fireEvent, render, screen } from "../../test/render";
import { Feedback } from "./Feedback";

/** Holds the two states as the layout does. */
function Page({ isOpen = false }: { isOpen?: boolean }) {
	const [open, setOpen] = useState(isOpen);
	const [marking, setMarking] = useState(false);
	return (
		<Feedback
			open={open}
			onOpenChange={setOpen}
			marking={marking}
			onMarkingChange={setMarking}
		/>
	);
}

/** Loads the component again, with a panel whose code is missing. */
async function feedbackWithoutPanel() {
	vi.resetModules();
	vi.doMock("./FeedbackPanel", () => {
		throw new Error("404");
	});
	return (await import("./Feedback")).Feedback;
}

describe("Feedback", () => {
	afterEach(() => {
		vi.doUnmock("./FeedbackPanel");
	});

	it("should show the button when nobody asked for the panel", () => {
		const expectedResult = "Feedback";

		render(<Page />);
		const result = screen.getByRole("button");

		expect(result).toHaveAccessibleName(expectedResult);
	});

	it("should start feedback mode when the visitor presses M before the code is there", async () => {
		render(<Page />);

		const expectedResult = "Feedback mode";

		// `act` waits for the code of the panel.
		await act(async () => {
			fireEvent.keyDown(document.body, { key: "m" });
		});
		const result = await screen.findByRole("region", { name: expectedResult });

		expect(result).toBeInTheDocument();
	});

	it("should open the panel when the page asks for it before the code is there", async () => {
		const expectedResult = "dialog";

		await act(async () => {
			render(<Page isOpen />);
		});
		const result = await screen.findByRole("dialog");

		expect(result).toHaveAttribute("role", expectedResult);
	});

	it("should keep the button when the code of the panel does not load", async () => {
		const Broken = await feedbackWithoutPanel();

		const expectedResult = "Feedback";

		await act(async () => {
			render(
				<Broken
					open
					onOpenChange={() => {}}
					marking={false}
					onMarkingChange={() => {}}
				/>,
			);
		});
		const result = screen.getByRole("button");

		expect(result).toHaveAccessibleName(expectedResult);
	});
});
