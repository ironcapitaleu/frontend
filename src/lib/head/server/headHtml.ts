import {
	SERVED_COMPANY_META,
	type ServedCompany,
	servedCompanyContent,
} from "../../company/servedCompany";
import type { PageHead } from "../pageHead";
import { MissingHtmlPlace } from "./errors";
import type { Thing } from "./structuredData";

/** The title of the built `index.html`, before the head of a page takes its place. */
const TITLE = /<title>[^<]*<\/title>/;

/** The title of the link preview in `index.html`. */
const PREVIEW_TITLE = /<meta property="og:title"[^>]*>/;

const HEAD_END = "</head>";

/** The empty element of `index.html` that the app renders into. */
const EMPTY_ROOT = '<div id="root"></div>';

const ESCAPES: Readonly<Record<string, string>> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
};

/**
 * Returns `html`, the text of `index.html`, with `head` in its `<head>`. It writes the title, the
 * description, the canonical link, the robots rule, and the link preview tags of the page.
 * `index.html` holds the tags that every page shares, such as the image.
 *
 * @throws MissingHtmlPlace when `html` has no title, no title of the link preview, or no end of
 * the head.
 */
export function withPageHead(html: string, head: PageHead): string {
	if (!TITLE.test(html)) {
		throw new MissingHtmlPlace("<title>");
	}
	if (!PREVIEW_TITLE.test(html)) {
		throw new MissingHtmlPlace("og:title");
	}
	if (!html.includes(HEAD_END)) {
		throw new MissingHtmlPlace(HEAD_END);
	}
	// A function as the replacement keeps a `$` of a company name as it is.
	return html
		.replace(TITLE, () => `<title>${escapeHtml(head.title)}</title>`)
		.replace(PREVIEW_TITLE, () => meta("property", "og:title", head.title))
		.replace(HEAD_END, () => `${headTags(head)}${HEAD_END}`);
}

/**
 * Returns `html`, the text of `index.html`, with `summary` in the element that the app renders into.
 * The app replaces the summary when it starts.
 *
 * @throws MissingHtmlPlace when `html` has no empty element for the app.
 */
export function withSummary(html: string, summary: string): string {
	if (!html.includes(EMPTY_ROOT)) {
		throw new MissingHtmlPlace(EMPTY_ROOT);
	}
	return html.replace(EMPTY_ROOT, () => `<div id="root">${summary}</div>`);
}

/**
 * Returns `html` with `things` in its `<head>` as JSON-LD, the format in which a search engine reads
 * schema.org. A browser shows nothing of it.
 *
 * @throws MissingHtmlPlace when `html` has no end of the head.
 */
export function withStructuredData(
	html: string,
	things: readonly Thing[],
): string {
	if (!html.includes(HEAD_END)) {
		throw new MissingHtmlPlace(HEAD_END);
	}
	const json = JSON.stringify({
		"@context": "https://schema.org",
		"@graph": things,
	});
	// A `<` of a company name must not end the script element.
	const safeJson = json.replaceAll("<", "\\u003c");
	return html.replace(
		HEAD_END,
		() => `<script type="application/ld+json">${safeJson}</script>${HEAD_END}`,
	);
}

/**
 * Returns `html` with a meta tag that names `company`, so the app loads its file at once.
 *
 * @throws MissingHtmlPlace when `html` has no end of the head.
 */
export function withServedCompany(
	html: string,
	company: ServedCompany,
): string {
	if (!html.includes(HEAD_END)) {
		throw new MissingHtmlPlace(HEAD_END);
	}
	const tag = meta("name", SERVED_COMPANY_META, servedCompanyContent(company));
	return html.replace(HEAD_END, () => `${tag}${HEAD_END}`);
}

/** The tags of `head` other than its two titles. A part that `head` does not have gives no tag. */
function headTags({ description, canonical, indexable }: PageHead): string {
	return [
		meta("name", "description", description),
		canonical === null
			? ""
			: `<link rel="canonical" href="${escapeHtml(canonical)}">`,
		meta("name", "robots", indexable ? null : "noindex"),
		meta("property", "og:description", description),
		meta("property", "og:url", canonical),
	].join("");
}

function meta(
	key: "name" | "property",
	name: string,
	content: string | null,
): string {
	return content === null
		? ""
		: `<meta ${key}="${name}" content="${escapeHtml(content)}">`;
}

function escapeHtml(text: string): string {
	return text.replace(/[&<>"]/g, (char) => ESCAPES[char]);
}
