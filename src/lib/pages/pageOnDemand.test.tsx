import { act, type ReactNode, Suspense } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RouteErrorBoundary } from "@/components/status/RouteErrorBoundary";
import { render, screen } from "@/test/render";
import { FailedPageLoad, loadEveryPage, pageOnDemand } from "./pageOnDemand";

const module = { default: () => <p>Page</p> };

describe("pageOnDemand", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should render when its code loads after a render that failed", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const Page = pageOnDemand(
			vi.fn().mockRejectedValueOnce(new Error("404")).mockResolvedValue(module),
		);
		const pageAt = (path: string) => (
			<RouteErrorBoundary path={path} fallback={() => <p>Error</p>}>
				<Page />
			</RouteErrorBoundary>
		);
		const { rerender } = await act(async () => render(pageAt("/a")));
		await Page.load();

		const expectedResult = "Page";

		await act(async () => rerender(pageAt("/b")));
		const result = screen.getByText(/Page|Error/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should render at once when its code is there", async () => {
		const Page = pageOnDemand(async () => module);
		await Page.load();

		const expectedResult = "Page";

		render(<Page />);
		const result = screen.getByText("Page");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should load its code when it renders without a load before", async () => {
		const Page = pageOnDemand(async () => module);

		const expectedResult = "Page";

		await act(async () => {
			render(
				<Suspense>
					<Page />
				</Suspense>,
			);
		});
		const result = screen.getByText("Page");

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should load its code again when the visitor comes back after a failure", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const Page = pageOnDemand(
			vi.fn().mockRejectedValueOnce(new Error("404")).mockResolvedValue(module),
		);
		const pageAt = (path: string, page: ReactNode) => (
			<RouteErrorBoundary path={path} fallback={() => <p>Error</p>}>
				{page}
			</RouteErrorBoundary>
		);
		const { rerender } = await act(async () =>
			render(pageAt("/about", <Page />)),
		);
		await act(async () => rerender(pageAt("/", <p>Home</p>)));

		const expectedResult = "Page";

		await act(async () => rerender(pageAt("/about", <Page />)));
		const result = screen.getByText(/Page|Error/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should import its code once when it loads twice", async () => {
		const importPage = vi.fn(async () => module);
		const Page = pageOnDemand(importPage);

		const expectedResult = 1;

		await Promise.all([Page.load(), Page.load()]);
		const result = importPage.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should fail with an app error when the import fails", async () => {
		const Page = pageOnDemand(
			vi.fn().mockRejectedValueOnce(new Error("404")).mockResolvedValue(module),
		);

		const expectedResult = new FailedPageLoad(new Error("404"));

		const result = Page.load();

		await expect(result).rejects.toEqual(expectedResult);
	});

	it("should load its code again when the load before failed", async () => {
		const importPage = vi
			.fn()
			.mockRejectedValueOnce(new Error("404"))
			.mockResolvedValue(module);
		const Page = pageOnDemand(importPage);
		await Page.load().catch(() => {});

		const expectedResult = 2;

		await Page.load();
		const result = importPage.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});

describe("loadEveryPage", () => {
	it("should load a page when nothing rendered it yet", async () => {
		const importPage = vi.fn(async () => module);
		pageOnDemand(importPage);

		const expectedResult = 1;

		await loadEveryPage();
		const result = importPage.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
