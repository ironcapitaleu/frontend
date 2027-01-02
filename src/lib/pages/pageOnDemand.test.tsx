import { act, type ReactNode, startTransition, Suspense } from "react";
import { Route, Routes } from "react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import Layout from "@/components/Layout";
import { RouteErrorBoundary } from "@/components/status/RouteErrorBoundary";
import { render, screen } from "@/test/render";
import { FailedPageLoad, loadEveryPage, pageOnDemand } from "./pageOnDemand";

const module = { default: () => <p>Page</p> };

/** Shows `page` at `path` inside the error boundary of the app. */
function pageAt(path: string, page: ReactNode) {
	return (
		<RouteErrorBoundary path={path} fallback={() => <p>Error</p>}>
			{page}
		</RouteErrorBoundary>
	);
}

describe("pageOnDemand", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should keep the old content when an update shows a page whose code is not there", async () => {
		let finish = () => {};
		const Page = pageOnDemand<object>(
			() =>
				new Promise<typeof module>((resolve) => {
					finish = () => resolve(module);
				}),
		);
		const { rerender } = render(<p>Loading</p>);
		const shown = () => screen.getByText(/Loading|Page/).textContent;

		const expectedResult = { during: "Loading", after: "Page" };

		await act(async () => rerender(<Page />));
		const during = shown();
		await act(async () => finish());
		const result = { during, after: shown() };

		expect(result).toEqual(expectedResult);
	});

	it("should render when its code loads after a render that failed", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const Page = pageOnDemand(
			vi.fn().mockRejectedValueOnce(new Error("404")).mockResolvedValue(module),
		);
		const { rerender } = await act(async () => render(pageAt("/a", <Page />)));
		await Page.load();

		const expectedResult = "Page";

		await act(async () => rerender(pageAt("/b", <Page />)));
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

	it("should pass its props to the component when its code is there", async () => {
		const Tab = pageOnDemand<{ name: string }>(async () => ({
			default: ({ name }) => <p>{`Tab ${name}`}</p>,
		}));
		await Tab.load();

		const expectedResult = "Tab Segments";

		render(<Tab name="Segments" />);
		const result = screen.getByText(/^Tab/);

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
		const { rerender } = await act(async () =>
			render(pageAt("/about", <Page />)),
		);
		await act(async () => rerender(pageAt("/", <p>Home</p>)));

		const expectedResult = "Page";

		await act(async () => rerender(pageAt("/about", <Page />)));
		const result = screen.getByText(/Page|Error/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should import its code once when a change of page fails", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const importPage = vi
			.fn()
			.mockRejectedValueOnce(new Error("404"))
			.mockResolvedValue(module);
		const Page = pageOnDemand(importPage);
		const { rerender } = render(pageAt("/", <p>Home</p>));

		const expectedResult = 1;

		await act(async () => rerender(pageAt("/about", <Page />)));
		const result = importPage.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should load its code again when the load failed after the visitor left", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		let fail = () => {};
		const Page = pageOnDemand(
			vi
				.fn()
				.mockImplementationOnce(
					() =>
						new Promise((_, reject) => {
							fail = () => reject(new Error("offline"));
						}),
				)
				.mockResolvedValue(module),
		);
		const { rerender } = render(pageAt("/", <p>Home</p>));
		await act(async () =>
			startTransition(() => rerender(pageAt("/about", <Page />))),
		);
		await act(async () => rerender(pageAt("/screener", <p>Screener</p>)));
		await act(async () => fail());

		const expectedResult = "Page";

		await act(async () => rerender(pageAt("/about", <Page />)));
		const result = screen.getByText(/Page|Error/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should show the footer together with the page when the code of the first page arrives late", async () => {
		let finish = () => {};
		const Page = pageOnDemand<object>(
			() =>
				new Promise((resolve) => {
					finish = () => resolve(module);
				}),
		);
		await act(async () => {
			render(
				<Routes>
					<Route element={<Layout errorFallback={() => null} />}>
						<Route path="/" element={<Page />} />
					</Route>
				</Routes>,
			);
		});

		const showsFooter = () => screen.queryByRole("contentinfo") !== null;

		const expectedResult = { during: false, after: true };

		const during = showsFooter();
		await act(async () => finish());
		const result = { during, after: showsFooter() };

		expect(result).toEqual(expectedResult);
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

	it("should load the code that a page adds when the page itself loads", async () => {
		const importCharts = vi.fn(async () => module);
		pageOnDemand(async () => {
			pageOnDemand(importCharts);
			return module;
		});

		const expectedResult = 1;

		await loadEveryPage();
		const result = importCharts.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should load the code that a page adds when another page does not load", async () => {
		const importCharts = vi.fn(async () => module);
		const broken = vi.fn(async () => module);
		broken.mockRejectedValueOnce(new Error("404"));
		pageOnDemand(broken);
		pageOnDemand(async () => {
			pageOnDemand(importCharts);
			return module;
		});

		const expectedResult = 1;

		await loadEveryPage().catch(() => {});
		const result = importCharts.mock.calls.length;

		expect(result).toBe(expectedResult);
	});
});
