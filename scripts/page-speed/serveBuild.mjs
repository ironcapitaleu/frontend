import { existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { gzipSync } from "node:zlib";

const TYPES = {
	".css": "text/css",
	".html": "text/html",
	".js": "text/javascript",
	".json": "application/json",
	".svg": "image/svg+xml",
	".woff2": "font/woff2",
};

/**
 * Serves the build as the host does, compressed: the static files, the HTML of each public page, and
 * the answer of the function for a company page.
 *
 * @param {string} dir The folder of the build.
 * @param {(pathname: string, host: object) => Promise<Response>} answerCompanyPage
 * @returns {Promise<{ url: string, close: () => void }>}
 */
export async function serveBuild(dir, answerCompanyPage) {
	const load = (pathname) => {
		const path = [pathname, `${pathname}.html`, `${pathname}index.html`]
			.map((name) => join(dir, name))
			.find((name) => existsSync(name) && statSync(name).isFile());
		return path === undefined
			? new Response(null, { status: 404 })
			: new Response(readFileSync(path), {
					headers: { "content-type": TYPES[extname(path)] ?? "text/plain" },
				});
	};
	const answer = (pathname) =>
		pathname.startsWith("/companies/")
			? answerCompanyPage(pathname, {
					loadAsset: async (path) => load(path),
					answerWithoutFunction: async () => load("/app"),
				})
			: load(pathname);

	const server = createServer(async (request, response) => {
		const { pathname } = new URL(request.url ?? "/", "http://localhost");
		const answered = await answer(pathname);
		response.writeHead(answered.status, {
			"content-type": answered.headers.get("content-type") ?? "text/plain",
			"content-encoding": "gzip",
		});
		response.end(gzipSync(Buffer.from(await answered.arrayBuffer())));
	});
	await new Promise((resolve) => {
		server.listen(0, resolve);
	});
	return {
		url: `http://localhost:${server.address().port}`,
		close: () => server.close(),
	};
}
