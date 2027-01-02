import { canonicalTab } from "../../company/canonicalTab";
import type { CompanyFile } from "../../company/companyFile";
import { companyFilePath, GOLD_FILES_URL } from "../../company/goldFilePaths";
import { parseCompanyFile } from "../../company/parseCompanyFile";
import { type CompanyTab, findTab } from "../../company/tabs";
import { Ticker } from "../../domain/ticker";
import { log } from "../../log/log";
import { companyAddress, companyHead } from "../pageHead";
import { FailedAssetRequest } from "./errors";
import {
	withPageHead,
	withServedCompany,
	withStructuredData,
	withSummary,
} from "./headHtml";
import { type ListingShard, shardOf, shardPath } from "./listingShard";
import { renderSummary } from "./renderSummary";
import { companyData } from "./structuredData";

/** What the function of the company pages gets from its host. */
export interface CompanyPageHost {
	/** Loads a static file of the deployment by its path, such as `/data/listings/3.json`. */
	loadAsset(path: string): Promise<Response>;
	/** Answers the request as the host does without the function. */
	answerWithoutFunction(): Promise<Response>;
}

/**
 * Answers the request for a company page with the HTML of the app, the head of the company, its
 * structured data, and the summary of the tab. A reader without JavaScript gets the title, the link
 * preview, and the main figures of the tab. An unknown company or tab gets the status 404, and the
 * app shows its "not found" page. The HTML also names the company for the app, and lists the code of
 * the page, so the browser loads the code and the figures early.
 *
 * The head is the one that the app writes after it loads. If a step fails, the host answers
 * with `app.html`, which has none of these parts, and the failure is logged. If only the company file fails,
 * the page keeps its structured data and a head in general words. If only the summary fails, the
 * page keeps its head and its structured data. The host also answers any address that is not the
 * address of a company page, and one with a slash at the end.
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
			loadFile("/app-company", host),
			findListing(address.symbol, host),
		]);
		const tab = findTab(address.segment);
		const file =
			listing !== null && tab !== null
				? await loadCompany(listing.cik, pathname, host)
				: null;
		const head = companyHead(
			address.symbol,
			address.segment,
			listing === null ? [] : [listing],
			file,
		);
		const headers = new Headers(page.headers);
		// The tag names the file without the head, so a browser must not keep it for this page.
		headers.delete("ETag");
		headers.delete("Content-Length");
		const html = withPageHead(await page.text(), head);
		const filled =
			listing !== null && tab !== null
				? addSummary(
						withServedCompany(
							withStructuredData(html, companyData(listing, tab, file)),
							{ symbol: address.symbol.toUpperCase(), cik: listing.cik },
						),
						pathname,
						tab,
						file,
					)
				: html;
		return new Response(filled, {
			status: head.indexable ? 200 : 404,
			headers,
		});
	} catch (error) {
		logFailure("A company page went out without its head", pathname, error);
		return host.answerWithoutFunction();
	}
}

/** Loads the file of one company. Returns `null` and logs the failure if that fails. */
async function loadCompany(
	cik: string,
	pathname: string,
	host: CompanyPageHost,
): Promise<CompanyFile | null> {
	try {
		const file = await loadFile(
			`${GOLD_FILES_URL}/${companyFilePath(cik)}`,
			host,
		);
		return parseCompanyFile(await file.json());
	} catch (error) {
		logFailure("A company page went out without its figures", pathname, error);
		return null;
	}
}

/** Adds the summary of one tab of a company to `html`. Returns `html` as it is without a file, or if that fails. */
function addSummary(
	html: string,
	pathname: string,
	tab: CompanyTab,
	file: CompanyFile | null,
): string {
	if (file === null) {
		return html;
	}
	try {
		const { key, statement, breakdown } = canonicalTab(tab, file);
		return withSummary(html, renderSummary(file, key, statement ?? breakdown));
	} catch (error) {
		logFailure("A company page went out without its summary", pathname, error);
		return html;
	}
}

function logFailure(message: string, path: string, error: unknown): void {
	log("error", "company_page_failure", message, {
		path,
		error: error instanceof Error ? error.message : `${error}`,
	});
}

/** Finds the company of `symbol`, or `null` if no company has it. */
async function findListing(symbol: string, host: CompanyPageHost) {
	const ticker = Ticker.tryParse(symbol);
	if (ticker === null) {
		return null;
	}
	const file = await loadFile(shardPath(shardOf(ticker.value)), host);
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
