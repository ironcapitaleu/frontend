import type { FeedbackDependencies } from "./handleFeedback";
import type { CountStore } from "./kvReportLimiter";
import { kvReportLimiter } from "./kvReportLimiter";
import type { LinearDestination } from "./linearIssueTracker";
import { linearIssueTracker } from "./linearIssueTracker";
import type { FeedbackEnvironment } from "./ports";
import { turnstileHumanCheck } from "./turnstileHumanCheck";

/**
 * The bindings and variables of the Pages project that the feedback function reads. `wrangler.toml`
 * sets `FEEDBACK_ENVIRONMENT` and binds `FEEDBACK_LIMITS`. The secrets live in the dashboard.
 */
export interface FeedbackEnv {
	readonly FEEDBACK_ENVIRONMENT?: string;
	readonly FEEDBACK_LIMITS?: CountStore;
	readonly FEEDBACK_HASH_KEY?: string;
	readonly TURNSTILE_SECRET_KEY?: string;
	readonly LINEAR_API_KEY?: string;
}

/** The team, the Triage state, and the labels of the reports in Linear. */
export const LINEAR_DESTINATION: LinearDestination = {
	teamId: "2f641ff7-6c29-4aa7-9bc5-659ff838e4ad",
	stateId: "72157e33-8437-434f-87fb-523c99b060e2",
	labelIds: ["06bfa9b9-4cf1-434b-a3b1-ae1054ff758d"],
	environmentLabelIds: {
		development: "7ed286b3-0386-40ca-b120-f45a9909cbd5",
		production: "73b17a63-1c9d-41d4-824d-d93516c3edbb",
	},
	kindLabelIds: {
		broke: "011b174f-cd9a-404c-8e07-d04eb52a304b",
		"looks-wrong": "93361539-8601-4862-a8bd-3b062ab58ee6",
		idea: "1f768ecf-4c11-4a60-9978-b458e0a4b4d8",
	},
};

/**
 * Builds the real dependencies of the handler from the environment of the function, or returns
 * `null` when a secret is missing. Any value of `FEEDBACK_ENVIRONMENT` but `production` counts as
 * development, so a preview deployment never files a production report.
 */
export function feedbackDependencies(
	env: FeedbackEnv,
	send: typeof fetch,
): FeedbackDependencies | null {
	const { FEEDBACK_HASH_KEY, TURNSTILE_SECRET_KEY, LINEAR_API_KEY } = env;
	if (!FEEDBACK_HASH_KEY || !TURNSTILE_SECRET_KEY || !LINEAR_API_KEY) {
		return null;
	}
	const environment: FeedbackEnvironment =
		env.FEEDBACK_ENVIRONMENT === "production" ? "production" : "development";
	return {
		issueTracker: linearIssueTracker(LINEAR_API_KEY, LINEAR_DESTINATION, send),
		humanCheck: turnstileHumanCheck(TURNSTILE_SECRET_KEY, send),
		limiter: kvReportLimiter(env.FEEDBACK_LIMITS ?? null),
		environment,
		hashKey: FEEDBACK_HASH_KEY,
		nowSeconds: () => Math.floor(Date.now() / 1000),
	};
}
