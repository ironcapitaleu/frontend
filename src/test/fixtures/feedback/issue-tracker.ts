import type {
	FeedbackIssue,
	IssueTracker,
} from "../../../lib/feedback/server/ports";
import { FailedIssueFiling } from "../../../lib/feedback/server/ports";

/** A {@link IssueTracker} fake that files every issue into its `issues` list. */
export function recordingIssueTracker(): IssueTracker & {
	readonly issues: FeedbackIssue[];
} {
	const issues: FeedbackIssue[] = [];
	return {
		issues,
		fileIssue: async (issue) => {
			issues.push(issue);
		},
	};
}

/** A {@link IssueTracker} fake that refuses every issue. */
export const alwaysFailingIssueTracker: IssueTracker = {
	fileIssue: async () => {
		throw new FailedIssueFiling("Linear is down");
	},
};
