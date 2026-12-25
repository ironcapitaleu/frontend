import { Ticker } from "../../domain/ticker";
import { log } from "../../log/log";
import { companyAddress, companyHead } from "../pageHead";
import { FailedAssetRequest } from "./errors";
import { withPageHead } from "./headHtml";
import { type ListingShard, shardOf } from "./listingShard";

/** What the function of the company pages gets from its host. */
export interface CompanyPageHost {
	/** Loads a static file of the deployment by its path, such as `/data/listings/3.json`. */
	loadAsset(path: string): Promise<Response>;
	/** Answers the request as the host does without the function. */
	answerWithoutFunction(): Promise<Response>;
}

/**
 * Answers the request for a company page with the HTML of the app and the head of the company, so
 * a reader without JavaScript gets the title and the link preview. An unknown company or tab gets
 * the status 404, and the app shows its "not found" page.
 *
 * The head is the one that the app writes after it loads. If a step fails, the visitor gets the
 * page without the head, and the failure is logged. The host also answers any address that is not
 * the address of a company page, and one with a slash at the end.
 */
export async function answerCompanyPage(
	pathname: string,
	host: CompanyPageHost,
): Promise<Response> {
	const address = pathname.endsWith("/") ? null : companyAddress(pathname);
	if (address === null) {
		return host.answerWithoutFunction();
	}
	try {
		const [page, listing] = await Promise.all([
			loadFile("/", host),
			findListing(address.symbol, host),
		]);
		const head = companyHead(
			address.symbol,
			address.segment,
			listing === null ? [] : [listing],
		);
		const headers = new Headers(page.headers);
		// The tag names the file without the head, so a browser must not keep it for this page.
		headers.delete("ETag");
		headers.delete("Content-Length");
		return new Response(withPageHead(await page.text(), head), {
			status: head.indexable ? 200 : 404,
			headers,
		});
	} catch (error) {
		log(
			"error",
			"company_page_failure",
			"A company page went out without its head",
			{
				path: pathname,
				error: error instanceof Error ? error.message : `${error}`,
			},
		);
		return host.answerWithoutFunction();
	}
}

/** Finds the company of `symbol`, or `null` if no company has it. */
async function findListing(symbol: string, host: CompanyPageHost) {
	const ticker = Ticker.tryParse(symbol);
	if (ticker === null) {
		return null;
	}
	const file = await loadFile(
		`/data/listings/${shardOf(ticker.value)}.json`,
		host,
	);
	const shard = (await file.json()) as ListingShard;
	return Object.hasOwn(shard, ticker.value) ? shard[ticker.value] : null;
}

async function loadFile(
	path: string,
	host: CompanyPageHost,
): Promise<Response> {
	const response = await host.loadAsset(path);
	if (!response.ok) {
		throw new FailedAssetRequest(path, response.status);
	}
	return response;
}
