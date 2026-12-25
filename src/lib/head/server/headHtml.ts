import type { PageHead } from "../pageHead";
import { MissingHtmlPlace } from "./errors";

/** The title of `index.html`, which every page has before the app runs. */
const TITLE = /<title>[^<]*<\/title>/;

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
 * Returns `html`, the text of `index.html`, with `head` in its `<head>`: the title, the
 * description, the canonical link, the robots rule, and the tags of the link preview.
 *
 * @throws MissingHtmlPlace when `html` has no title or no end of the head.
 */
export function withPageHead(html: string, head: PageHead): string {
	if (!TITLE.test(html)) {
		throw new MissingHtmlPlace("<title>");
	}
	if (!html.includes(HEAD_END)) {
		throw new MissingHtmlPlace(HEAD_END);
	}
	// A function as the replacement keeps a `$` of a company name as it is.
	return html
		.replace(TITLE, () => `<title>${escapeHtml(head.title)}</title>`)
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

/** The tags of `head` other than the title. A part that `head` does not have gives no tag. */
function headTags({
	title,
	description,
	canonical,
	indexable,
}: PageHead): string {
	return [
		meta("name", "description", description),
		canonical === null
			? ""
			: `<link rel="canonical" href="${escapeHtml(canonical)}">`,
		meta("name", "robots", indexable ? null : "noindex"),
		meta("property", "og:site_name", "Arkadic"),
		meta("property", "og:type", "website"),
		meta("property", "og:title", title),
		meta("property", "og:description", description),
		meta("property", "og:url", canonical),
		meta("name", "twitter:card", "summary"),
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
