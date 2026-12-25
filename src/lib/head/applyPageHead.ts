import type { PageHead } from "./pageHead";

/**
 * Writes `head` into the `<head>` of the document: the title, the description,
 * the canonical link, and the robots rule. A part that `head` does not have
 * leaves the document, so none of these four remains from the page before. The
 * tags of the link preview and the structured data stay as the host wrote them,
 * because their readers load the HTML of each address.
 */
export function applyPageHead(head: PageHead): void {
	document.title = head.title;
	setElement("meta", "name", "description", "content", head.description);
	setElement("link", "rel", "canonical", "href", head.canonical);
	setElement(
		"meta",
		"name",
		"robots",
		"content",
		head.indexable ? null : "noindex",
	);
}

/**
 * Gives the one `<tag key="name">` of the head the `value` in `attribute`. It
 * adds a missing element, and removes the element if `value` is `null`.
 */
function setElement(
	tag: "meta" | "link",
	key: string,
	name: string,
	attribute: string,
	value: string | null,
): void {
	const present = document.head.querySelector(`${tag}[${key}="${name}"]`);
	if (value === null) {
		present?.remove();
		return;
	}
	const element = present ?? document.createElement(tag);
	element.setAttribute(key, name);
	element.setAttribute(attribute, value);
	if (present === null) {
		document.head.append(element);
	}
}
