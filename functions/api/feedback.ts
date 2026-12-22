import type { FeedbackEnv } from "../../src/lib/feedback/server/feedbackFunction";
import { feedbackDependencies } from "../../src/lib/feedback/server/feedbackFunction";
import { handleFeedback } from "../../src/lib/feedback/server/handleFeedback";
import { log } from "../../src/lib/log/log";

/**
 * The Pages Function at `/api/feedback`. It wires the real adapters and hands the request to
 * `handleFeedback`. Without its secrets it answers 503, so a missing secret shows in the panel
 * as a failed send, never as a lost report that looked sent.
 */
export const onRequestPost = async (context: {
	request: Request;
	env: FeedbackEnv;
}): Promise<Response> => {
	const dependencies = feedbackDependencies(context.env, fetch);
	if (dependencies === null) {
		log(
			"warn",
			"feedback_secret_missing",
			"The feedback function has no secrets, so it refused a report",
			{ environment: context.env.FEEDBACK_ENVIRONMENT ?? "unset" },
		);
		return Response.json({ outcome: "failed" }, { status: 503 });
	}
	return handleFeedback(context.request, dependencies);
};
