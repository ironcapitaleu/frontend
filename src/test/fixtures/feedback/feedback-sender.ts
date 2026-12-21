import type { FeedbackSender } from "../../../lib/feedback/feedbackSender";
import type {
	FeedbackOutcome,
	FeedbackReport,
} from "../../../lib/feedback/report";

/** A {@link FeedbackSender} fake that answers every report with one outcome and keeps each report. */
export interface RecordingFeedbackSender extends FeedbackSender {
	/** The reports sent so far, oldest first. */
	readonly sent: FeedbackReport[];
}

function alwaysAnswering(outcome: FeedbackOutcome): RecordingFeedbackSender {
	const sent: FeedbackReport[] = [];
	return {
		sent,
		send: async (report) => {
			sent.push(report);
			return outcome;
		},
	};
}

/** A sender fake that files every report. */
export const alwaysFilingSender = () => alwaysAnswering("filed");

/** A sender fake whose every report fails, as when Linear is down. */
export const alwaysFailingSender = () => alwaysAnswering("failed");

/** A sender fake that answers every report with the daily limit. */
export const alwaysLimitedSender = () => alwaysAnswering("limited");

/** A sender fake that never answers, to show the panel while it sends. */
export const neverAnsweringSender = (): FeedbackSender => ({
	send: () => new Promise(() => {}),
});
