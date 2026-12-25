/**
 * Rejects with `error` after 100 ms. A browser takes the focus from a button that is
 * off only in its next frame, so a request that fails at once hides a lost focus.
 */
export async function failSlowly(
	error = new Error("No answer"),
): Promise<never> {
	await new Promise((done) => setTimeout(done, 100));
	throw error;
}
