/**
 * Writes one structured log event as a JSON line: `level`, `timestamp`,
 * `event`, `message`, and `context`. Errors and warnings go to stderr, the
 * rest to stdout.
 *
 * @param {"info" | "debug" | "warn" | "error"} level The severity.
 * @param {string} event The `snake_case` name of the event.
 * @param {string} message What happened, for a person.
 * @param {object} context The values that explain the event.
 */
export function log(level, event, message, context) {
	const line = JSON.stringify({
		level,
		timestamp: new Date().toISOString(),
		event,
		message,
		context,
	});
	if (level === "error" || level === "warn") {
		console.error(line);
	} else {
		console.log(line);
	}
}
