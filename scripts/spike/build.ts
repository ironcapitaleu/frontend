// SPIKE STA-1037. `tsx scripts/spike/build.ts shards|html`: runs on dist/ after `vite build`.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseCompanyFile } from "../../src/lib/company/parseCompanyFile";
import { pageSymbol } from "../../src/lib/company/search";
import { companyBody, escapeHtml, headTags } from "../../src/lib/head/companyHtml";
import { companyHead } from "../../src/lib/head/pageHead";
import { SHARDS, shardOf } from "../../src/lib/head/symbolShard";
import { readableName } from "../../src/lib/company/name";

const started = Date.now();
const read = (path: string) => JSON.parse(readFileSync(`dist/data/${path}`, "utf8"));
const { cik, name, tickers } = read("companies.json").columns;
const listings = cik.map((c: string, i: number) => ({ cik: c, name: readableName(name[i]), tickers: tickers[i] }));
if (process.argv[2] === "shards") {
	const shards: Record<string, unknown>[] = Array.from({ length: SHARDS }, () => ({}));
	for (const l of listings)
		for (const s of [l.cik, ...l.tickers.map((t: string) => t.toUpperCase())]) shards[shardOf(s)][s] = [l.cik, l.name, l.tickers];
	mkdirSync("dist/data/symbols", { recursive: true });
	shards.forEach((shard, i) => writeFileSync(`dist/data/symbols/${i}.json`, JSON.stringify(shard)));
	console.log(`SPIKE shards ${SHARDS} files ${Date.now() - started} ms`);
} else {
	const shell = readFileSync("dist/index.html", "utf8");
	mkdirSync("dist/companies", { recursive: true });
	const screener = read("screener.json").columns;
	const active = new Set(screener.cik.filter((_: string, i: number) => screener.active?.[i] ?? true));
	const limit = process.argv[3] === "all" ? Infinity : Number(process.argv[3] ?? Infinity);
	const always = new Set(["0000320193", "0000019617", "0000034088"]);
	const chosen = listings.filter((l: any) => active.has(l.cik) && (process.argv[3] === "all" || l.tickers.length > 0 || always.has(l.cik)));
	chosen.sort((a: any, b: any) => Number(always.has(b.cik)) - Number(always.has(a.cik)));
	let count = 0, bytes = 0;
	for (const l of chosen.slice(0, limit)) {
		const symbol = pageSymbol(l);
		const head = companyHead(symbol, undefined, [l]);
		let body = "";
		try { body = companyBody(parseCompanyFile(read(`companies/${l.cik}.json`))); } catch { continue; }
		const html = shell
			.replace("<title>Arkadic</title>", () => `<title>${escapeHtml(head.title)}</title>`)
			.replace("</head>", () => `${headTags(head)}</head>`)
			.replace('<div id="root"></div>', () => `<div id="root">${body}</div>`);
		writeFileSync(`dist/companies/${symbol}.html`, html);
		count++; bytes += html.length;
	}
	console.log(`SPIKE html ${count} files ${bytes} bytes ${Date.now() - started} ms`);
}
