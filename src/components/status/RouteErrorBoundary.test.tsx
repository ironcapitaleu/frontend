import type { ReactNode } from "react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { FailedPageLoad } from "@/lib/pages/pageOnDemand";
import { render, screen } from "../../test/render";
import { RouteErrorBoundary } from "./RouteErrorBoundary";

/** A page that throws while it renders. */
function BrokenPage(): never {
	throw new Error("broken");
}

/** A page whose code did not load. */
function MissingPage(): never {
	throw new FailedPageLoad("404");
}

/** Whether {@link FlakyPage} throws on its next render. */
const flaky = { broken: true };

/** A page that throws while `flaky.broken` holds. */
function FlakyPage() {
	if (flaky.broken) throw new Error("broken");
	return <p>Page</p>;
}

/** Renders the boundary around a page, with a fallback that offers a retry. */
function renderBoundary(page: ReactNode, path = "/a") {
	return render(
		<RouteErrorBoundary
			path={path}
			fallback={(retry) => (
				<button type="button" onClick={retry}>
					Fallback
				</button>
			)}
		>
			{page}
		</RouteErrorBoundary>,
	);
}

describe("RouteErrorBoundary", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should show the page when it renders without an error", () => {
		renderBoundary(<p>Page</p>);

		const expectedResult = "Page";

		const result = screen.getByText("Page");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should show the fallback when the page throws", () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		renderBoundary(<BrokenPage />);

		const expectedResult = "Fallback";

		const result = screen.getByRole("button");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should log one structured line when the page throws", () => {
		const log = vi.spyOn(console, "error").mockImplementation(() => {});
		renderBoundary(<BrokenPage />);

		const expectedResult = expect.objectContaining({
			level: "error",
			event: "page_render_failure",
			context: { error_name: "Error", path: "/a" },
		});

		const result = log.mock.calls
			.map(([line]) => line)
			.filter((line) => typeof line === "string" && line.startsWith("{"))
			.map((line) => JSON.parse(line as string));

		expect(result).toEqual([expectedResult]);
	});

	it("should show the page again when retry is pressed after the error clears", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		flaky.broken = true;
		renderBoundary(<FlakyPage />);
		flaky.broken = false;

		const expectedResult = "Page";

		await userEvent.click(screen.getByRole("button", { name: "Fallback" }));
		const result = screen.getByText("Page");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should load the document again when retry is pressed after the code of the page did not load", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const reload = vi.fn();
		render(
			<RouteErrorBoundary
				path="/a"
				reload={reload}
				fallback={(retry) => (
					<button type="button" onClick={retry}>
						Fallback
					</button>
				)}
			>
				<MissingPage />
			</RouteErrorBoundary>,
		);

		const expectedResult = 1;

		await userEvent.click(screen.getByRole("button", { name: "Fallback" }));
		const result = reload.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should show the page again when the route changes after an error", () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const { rerender } = renderBoundary(<BrokenPage />, "/a");

		const expectedResult = "Other page";

		rerender(
			<RouteErrorBoundary path="/b" fallback={() => <p>Fallback</p>}>
				<p>Other page</p>
			</RouteErrorBoundary>,
		);
		const result = screen.getByText("Other page");

		expect(result).toHaveTextContent(expectedResult);
	});
});
