/**
 * Rejects after the browser drew two frames. A browser takes the focus from a disabled
 * button when it draws a frame. A request that fails sooner hides the lost focus.
 */
export async function failSlowly(): Promise<never> {
	for (let frame = 0; frame < 2; frame += 1) {
		await new Promise(requestAnimationFrame);
	}
	// The second callback runs before its frame is drawn, so this waits for the rest.
	await new Promise((done) => setTimeout(done));
	throw new Error("No answer");
}
