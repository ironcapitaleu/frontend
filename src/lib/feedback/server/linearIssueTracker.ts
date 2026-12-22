import type { FeedbackKind } from "../questionnaire";
import type { FeedbackEnvironment, IssueTracker } from "./ports";
import { FailedIssueFiling } from "./ports";

const LINEAR_API_URL = "https://api.linear.app/graphql";

/** Where the reports land in Linear. */
export interface LinearDestination {
	readonly teamId: string;
	/** The state of a new report, such as Triage. */
	readonly stateId: string;
	/** The labels of every report, such as `Reported`. */
	readonly labelIds: readonly string[];
	/** The label of each environment. */
	readonly environmentLabelIds: Readonly<Record<FeedbackEnvironment, string>>;
	/** The label of each kind, such as `feedback:bug`. */
	readonly kindLabelIds: Readonly<Record<FeedbackKind, string>>;
}

const FILE_UPLOAD = `mutation FileUpload($contentType: String!, $filename: String!, $size: Int!) {
  fileUpload(contentType: $contentType, filename: $filename, size: $size) {
    success
    uploadFile { uploadUrl assetUrl headers { key value } }
  }
}`;

const ISSUE_CREATE = `mutation IssueCreate($input: IssueCreateInput!) {
  issueCreate(input: $input) { success }
}`;

interface UploadFile {
	uploadUrl: string;
	assetUrl: string;
	headers: { key: string; value: string }[];
}

/**
 * An {@link IssueTracker} that files a Linear issue through the GraphQL API. It uploads each
 * screenshot first, then puts the image in place of its `{{screenshot-N}}` mark.
 *
 * @param apiKey - The secret `LINEAR_API_KEY`, a personal API key of Linear.
 * @param destination - The team, state and labels of the issue.
 * @param send - The `fetch` to use. Tests pass a fake.
 */
export function linearIssueTracker(
	apiKey: string,
	destination: LinearDestination,
	send: typeof fetch,
): IssueTracker {
	const query = async <Data>(
		document: string,
		variables: Record<string, unknown>,
	): Promise<Data> => {
		const response = await send(LINEAR_API_URL, {
			method: "POST",
			headers: { "Content-Type": "application/json", Authorization: apiKey },
			body: JSON.stringify({ query: document, variables }),
		});
		const answer = (await response.json().catch(() => ({}))) as {
			data?: Data;
			errors?: { message: string }[];
		};
		if (!response.ok || answer.data === undefined || answer.errors) {
			const message =
				answer.errors?.[0]?.message ?? `status ${response.status}`;
			throw new FailedIssueFiling(message);
		}
		return answer.data;
	};

	return {
		fileIssue: async (issue) => {
			let body = issue.body;
			for (const [index, screenshot] of issue.screenshots.entries()) {
				const { fileUpload } = await query<{
					fileUpload: { success: boolean; uploadFile: UploadFile | null };
				}>(FILE_UPLOAD, {
					contentType: screenshot.contentType,
					filename: screenshot.fileName,
					size: screenshot.bytes.byteLength,
				});
				const upload = fileUpload.uploadFile;
				if (!fileUpload.success || upload === null) {
					throw new FailedIssueFiling("Linear refused the upload");
				}
				const stored = await send(upload.uploadUrl, {
					method: "PUT",
					headers: {
						"Content-Type": screenshot.contentType,
						"Cache-Control": "public, max-age=31536000",
						...Object.fromEntries(upload.headers.map((h) => [h.key, h.value])),
					},
					body: screenshot.bytes,
				});
				if (!stored.ok) {
					throw new FailedIssueFiling(`upload status ${stored.status}`);
				}
				// A function as the replacement keeps a `$&` or `$1` in the URL as it is.
				body = body.replace(
					`{{screenshot-${index}}}`,
					() => `![Screenshot ${index + 1}](${upload.assetUrl})`,
				);
			}
			const { issueCreate } = await query<{
				issueCreate: { success: boolean };
			}>(ISSUE_CREATE, {
				input: {
					teamId: destination.teamId,
					stateId: destination.stateId,
					title: issue.title,
					description: body,
					priority: issue.priority,
					labelIds: [
						...destination.labelIds,
						destination.environmentLabelIds[issue.environment],
						...issue.kinds.map((kind) => destination.kindLabelIds[kind]),
					],
				},
			});
			if (!issueCreate.success) {
				throw new FailedIssueFiling("Linear refused the issue");
			}
		},
	};
}
