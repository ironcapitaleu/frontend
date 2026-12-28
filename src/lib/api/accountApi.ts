import type { IsoDate } from "../company/types";

/**
 * The time after which a request without an answer fails. A dialog can stay open
 * during a request, so a request without a limit locks it.
 */
const REQUEST_TIMEOUT_MS = 30_000;

/** How the site reaches the account routes of the Arkadic API. */
export interface AccountApi {
	/** The address of the API, without a slash at the end. */
	readonly baseUrl: string;
	/** Resolves the access token, or `null` when nobody is signed in. */
	readonly accessToken: () => Promise<string | null>;
	/** The `fetch` to call the API with. A test passes a fake one. */
	readonly send?: typeof fetch;
	/** The time limit of one request, with the read of the token. */
	readonly timeoutMs?: number;
}

/**
 * Sends a request to `path` below `/v1/account`, with the access token of the
 * signed-in user. It resolves each answer, also an error answer.
 *
 * It rejects when nobody is signed in, when the network fails, and when the API
 * does not answer in time.
 */
export async function requestAccountApi(
	{
		baseUrl,
		accessToken,
		send = (input, init) => fetch(input, init),
		timeoutMs = REQUEST_TIMEOUT_MS,
	}: AccountApi,
	method: "GET" | "POST",
	path: string,
	body?: unknown,
): Promise<Response> {
	const signal = AbortSignal.timeout(timeoutMs);
	const token = await Promise.race([accessToken(), abortOf(signal)]);
	if (token === null) throw new Error("nobody is signed in");
	const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
	if (body !== undefined) headers["Content-Type"] = "application/json";
	return send(`${baseUrl}/v1/account${path}`, {
		method,
		headers,
		body: body === undefined ? undefined : JSON.stringify(body),
		signal,
	});
}

/** Rejects with the reason of `signal` when it aborts. */
function abortOf(signal: AbortSignal): Promise<never> {
	return new Promise((_resolve, reject) => {
		signal.addEventListener("abort", () => reject(signal.reason), {
			once: true,
		});
	});
}

/** Returns `value` as an object, or throws. */
export function readObject(value: unknown): Record<string, unknown> {
	if (typeof value !== "object" || value === null) throw unexpected("object");
	return value as Record<string, unknown>;
}

/** Returns the list in `field` of `object`, or throws. */
export function readList(
	object: Record<string, unknown>,
	field: string,
): unknown[] {
	const value = object[field];
	if (!Array.isArray(value)) throw unexpected(field);
	return value;
}

/** Returns the text in `field` of `object`, or throws. */
export function readText(
	object: Record<string, unknown>,
	field: string,
): string {
	const value = object[field];
	if (typeof value !== "string") throw unexpected(field);
	return value;
}

/** Returns the yes or no in `field` of `object`, or throws. */
export function readFlag(
	object: Record<string, unknown>,
	field: string,
): boolean {
	const value = object[field];
	if (typeof value !== "boolean") throw unexpected(field);
	return value;
}

/** Returns the count in `field` of `object`, a whole number from 0 on, or throws. */
export function readCount(
	object: Record<string, unknown>,
	field: string,
): number {
	const value = object[field];
	if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
		throw unexpected(field);
	}
	return value;
}

/** Returns the time in `field` of `object`, or throws. */
export function readTime(object: Record<string, unknown>, field: string): Date {
	const time = new Date(readText(object, field));
	if (Number.isNaN(time.getTime())) throw unexpected(field);
	return time;
}

/** Returns the date in `field` of `object`, such as `2026-12-24`, or throws. */
export function readDate(
	object: Record<string, unknown>,
	field: string,
): IsoDate {
	const text = readText(object, field);
	const time = Date.parse(`${text}T00:00:00Z`);
	if (
		!/^\d{4}-\d{2}-\d{2}$/.test(text) ||
		Number.isNaN(time) ||
		!new Date(time).toISOString().startsWith(text)
	) {
		throw unexpected(field);
	}
	return text as IsoDate;
}

/** The error names the field and never its value, which can be a full key. */
function unexpected(field: string): Error {
	return new Error(`the answer has no valid ${field}`);
}
