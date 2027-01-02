/** The events the app logs. One name per kind of event, in `snake_case`. */
export type LogEvent =
	| "page_render_failure"
	| "feedback_filing_failure"
	| "feedback_secret_missing"
	| "company_page_failure"
	| "chart_code_failure"
	| "chart_image_failure";

/** The levels of a log line. */
export type LogLevel = "info" | "debug" | "warn" | "error";

/**
 * Writes one structured log line as JSON, with the five fields of the log
 * format: level, timestamp, event, message and context. Never put a password,
 * a key or personal data in the context.
 *
 * @param level - The severity of the event.
 * @param event - The name of the event.
 * @param message - A short sentence about the event.
 * @param context - The details that explain the event.
 */
export function log(
	level: LogLevel,
	event: LogEvent,
	message: string,
	context: Readonly<Record<string, string>>,
): void {
	const line = JSON.stringify({
		level,
		timestamp: new Date().toISOString(),
		event,
		message,
		context,
	});
	console[level](line);
}
