// @vitest-environment node
// The function runs on Workers, so its tests use the Request of Node, not jsdom.
import { afterEach, describe, expect, it, vi } from "vitest";

import { onRequest } from "./[[path]]";

/** Sends a request for the page of Apple to the function, with `serve` as the static files. */
function send(method: string, serve: (url: URL) => Promise<Response>) {
	return onRequest({
		request: new Request("https://arkadic.dev/companies/AAPL", { method }),
		env: { ASSETS: { fetch: serve } },
		next: async () => new Response("as before"),
	});
}

/** The parts of `index.html` that the function needs. */
const APP_HTML =
	'<head><title>Arkadic</title><meta property="og:title" content="Arkadic" /></head>';

describe("onRequest", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should answer as before when the static files throw", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});

		const expectedResult = "as before";

		const response = await send("GET", async () => {
			throw new Error("down");
		});
		const result = await response.text();

		expect(result).toBe(expectedResult);
	});

	it.each(["GET", "HEAD"])(
		"should answer 404 when the method is %s and no shard has the company",
		async (method) => {
			const expectedResult = 404;

			const response = await send(method, async ({ pathname }) =>
				pathname === "/app-company"
					? new Response(APP_HTML)
					: Response.json({}),
			);
			const result = response.status;

			expect(result).toBe(expectedResult);
		},
	);

	// The rules of `public/_headers` depend on the host, such as `noindex` on arkadic.dev.
	it("should ask for the static files on the host of the request when it reads a page", async () => {
		const hosts = new Set<string>();

		const expectedResult = ["arkadic.dev"];

		await send("GET", async ({ host, pathname }) => {
			hosts.add(host);
			return pathname === "/app-company"
				? new Response(APP_HTML)
				: Response.json({});
		});
		const result = [...hosts];

		expect(result).toEqual(expectedResult);
	});

	it("should answer as before when the request does not read a page", async () => {
		const expectedResult = "as before";

		const response = await send("POST", async () => new Response("asset"));
		const result = await response.text();

		expect(result).toBe(expectedResult);
	});
});
