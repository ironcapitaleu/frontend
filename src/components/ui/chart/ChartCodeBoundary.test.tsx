import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FailedPageLoad } from "../../../lib/pages/pageOnDemand";
import { render } from "../../../test/render";
import { RouteErrorBoundary } from "../../status/RouteErrorBoundary";
import { ChartCodeBoundary } from "./ChartCodeBoundary";

function Chart({ error }: { error: Error }): never {
	throw error;
}

/** Renders a chart that throws `error`, on a page with an error page. */
function renderChart(error: Error) {
	return render(
		<RouteErrorBoundary path="/" fallback={() => "Error page"}>
			<ChartCodeBoundary>
				<Chart error={error} />
			</ChartCodeBoundary>
		</RouteErrorBoundary>,
	);
}

describe("ChartCodeBoundary", () => {
	beforeEach(() => {
		vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should give the error to the page when it is not a failed load", () => {
		const expectedResult = "Error page";

		const result = renderChart(new Error("bad data")).container.textContent;

		expect(result).toBe(expectedResult);
	});

	it("should log the failure when the code of the charts does not load", () => {
		const expectedResult = 1;

		renderChart(new FailedPageLoad("404"));
		const result = vi
			.mocked(console.error)
			.mock.calls.filter(([line]) =>
				String(line).includes('"chart_code_failure"'),
			).length;

		expect(result).toBe(expectedResult);
	});
});
