/** Query keys that carry a secret, such as the token of a sign-in link. A report never holds them. */
const SECRET_PARAMS = [
	"token_hash",
	"code",
	"access_token",
	"refresh_token",
	"authorization_id",
];

/**
 * An address as a report holds it: without the query keys that carry a secret, and without the
 * fragment, where a sign-in can put its tokens. A sign-in link that a visitor marks before they
 * use it then gives no one else a way to sign in.
 *
 * @param href - The full address, such as `window.location.href`.
 */
export function shareableAddress(href: string): URL {
	const url = new URL(href);
	for (const key of SECRET_PARAMS) {
		url.searchParams.delete(key);
	}
	url.hash = "";
	return url;
}
