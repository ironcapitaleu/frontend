// Finds the slow tests in a Vitest JSON report. `check.mjs` reads the report
// and prints what this module returns.

/** A test that takes this long or longer goes on the list. */
export const LIST_MS = 100;

/** A test that takes this long or longer fails the gate. */
export const FAIL_MS = 1000;

/**
 * Returns every test of `report` that took `LIST_MS` or longer, slowest
 * first, each as `{ file, name, ms }`. `file` is relative to `root`.
 */
export function findSlowTests(report, root) {
	const slow = [];
	for (const fileResult of report.testResults) {
		const file = fileResult.name.startsWith(`${root}/`)
			? fileResult.name.slice(root.length + 1)
			: fileResult.name;
		for (const test of fileResult.assertionResults) {
			const ms = Math.round(test.duration);
			if (ms >= LIST_MS) {
				slow.push({ file, name: test.fullName, ms });
			}
		}
	}
	return slow.sort((a, b) => b.ms - a.ms);
}

/** Returns the tests of `slow` that fail the gate. */
export function failingTests(slow) {
	return slow.filter((test) => test.ms >= FAIL_MS);
}

/**
 * Returns the GitHub Actions annotation for a slow test: an error when it
 * fails the gate, a warning when it is only listed.
 */
export function formatAnnotation(test) {
	const level = test.ms >= FAIL_MS ? "error" : "warning";
	const file = escapeProperty(test.file);
	const message = escapeMessage(`${test.name} (${test.ms} ms)`);
	return `::${level} file=${file},title=Slow unit test (${test.ms} ms)::${message}`;
}

/** Escapes the characters a workflow command reads in its message. */
function escapeMessage(text) {
	return text
		.replaceAll("%", "%25")
		.replaceAll("\r", "%0D")
		.replaceAll("\n", "%0A");
}

/** Escapes the characters a workflow command reads in a property value. */
function escapeProperty(text) {
	return escapeMessage(text).replaceAll(":", "%3A").replaceAll(",", "%2C");
}
