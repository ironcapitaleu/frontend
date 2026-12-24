// SPIKE STA-1037. A prototype, never merged.
import { parseCompanyFile } from "../../src/lib/company/parseCompanyFile";
import { Ticker } from "../../src/lib/domain/ticker";
import { companyBody, headTags } from "../../src/lib/head/companyHtml";
import { companyAddress, companyHead } from "../../src/lib/head/pageHead";
import { shardOf } from "../../src/lib/head/symbolShard";

interface Env {
	ASSETS: { fetch(url: URL | string): Promise<Response> };
}
type Entry = [cik: string, name: string, tickers: string[]];

export const onRequestGet = async ({ request, env }: { request: Request; env: Env }) => {
	const url = new URL(request.url);
	const shell = () => env.ASSETS.fetch(new URL("/", url));
	try {
		if (url.searchParams.has("spike-fail")) throw new Error("forced");
		const address = companyAddress(url.pathname);
		const symbol = address && Ticker.tryParse(address.symbol)?.value;
		if (!address || !symbol) return missing(await shell());
		const shard = await env.ASSETS.fetch(new URL(`/data/symbols/${shardOf(symbol)}.json`, url));
		if (!shard.ok) throw new Error(`shard ${shard.status}`);
		const entry = ((await shard.json()) as Record<string, Entry>)[symbol];
		if (entry === undefined) return missing(await shell());
		const [cik, name, tickers] = entry;
		const head = companyHead(symbol, address.segment, [{ cik, name, tickers }]);
		if (!head.indexable) return missing(await shell());
		const [html, file] = await Promise.all([
			shell(),
			env.ASSETS.fetch(new URL(`/data/companies/${cik}.json`, url)),
		]);
		const body = file.ok ? companyBody(parseCompanyFile(await file.json())) : "";
		const { HTMLRewriter } = globalThis as any;
		return new HTMLRewriter()
			.on("title", { element: (el: any) => el.setInnerContent(head.title) })
			.on("head", { element: (el: any) => el.append(headTags(head), { html: true }) })
			.on("#root", { element: (el: any) => el.setInnerContent(body, { html: true }) })
			.transform(new Response(html.body, { headers: { ...Object.fromEntries(html.headers), "x-spike": "edge" } }));
	} catch (error) {
		console.error(String(error));
		return shell();
	}
};

const missing = (shell: Response) =>
	new Response(shell.body, { status: 404, headers: shell.headers });
