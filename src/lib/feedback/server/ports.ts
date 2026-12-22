import type { FeedbackKind } from "../questionnaire";

/** The environment that received a report. */
export type FeedbackEnvironment = "development" | "production";

/** One screenshot of a report, as the issue tracker stores it. */
export interface IssueScreenshot {
	readonly fileName: string;
	readonly contentType: string;
	readonly bytes: ArrayBuffer;
}

/** The priority of an issue in the scale of Linear: 0 is none, 1 is urgent, 4 is low. */
export type IssuePriority = 0 | 1 | 2 | 3 | 4;

/** A report in the form of an issue: a title, a Markdown body, its kinds and priority, and its screenshots. */
export interface FeedbackIssue {
	readonly title: string;
	/**
	 * The Markdown body. `{{screenshot-N}}` marks the place of screenshot N, counted from 0. The
	 * tracker replaces the mark with the image after the upload.
	 */
	readonly body: string;
	readonly environment: FeedbackEnvironment;
	/** The kinds of the answers, then those of the marks, each once. Empty when the visitor picked none. */
	readonly kinds: readonly FeedbackKind[];
	/** The priority the issue starts with. */
	readonly priority: IssuePriority;
	readonly screenshots: readonly IssueScreenshot[];
}

/**
 * The port of the issue tracker that stores the reports. The real adapter files a Linear issue.
 * A method must not depend on `this`.
 */
export interface IssueTracker {
	/**
	 * Files the issue with its screenshots. The screenshots upload first, so a refused issue leaves
	 * them in the tracker's storage with no issue.
	 *
	 * @throws {FailedIssueFiling} When the tracker refuses the issue or a screenshot.
	 */
	fileIssue(issue: FeedbackIssue): Promise<void>;
}

/** The port of the check that a visitor is a human. The real adapter asks Turnstile. */
export interface HumanCheck {
	/**
	 * Resolves `true` when the token proves a human, and `false` otherwise. A failed request
	 * resolves `false`.
	 */
	verify(token: string, visitorIp: string): Promise<boolean>;
}

/**
 * The port of the count of reports per visitor. The real adapter counts in Workers KV. The
 * limit is soft: a failed count allows the report.
 */
export interface ReportLimiter {
	/**
	 * Counts one report of the visitor and resolves `true` while the visitor stays under the
	 * limits.
	 *
	 * @param visitorId - The HMAC of the address of the visitor, never the address itself.
	 * @param nowSeconds - The current time in Unix seconds.
	 */
	allow(visitorId: string, nowSeconds: number): Promise<boolean>;
}

/** The issue tracker refused an issue or a screenshot (failed-first pattern). */
export class FailedIssueFiling extends Error {
	constructor(reason: string) {
		super(
			`[FailedIssueFiling] The issue tracker did not file the report, Reason: '${reason}'`,
		);
		this.name = "FailedIssueFiling";
	}
}
