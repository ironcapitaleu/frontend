// @vitest-environment node
// The function runs on Workers, so its tests use the Request, File and crypto of Node, not jsdom.
import { describe, expect, it } from "vitest";

import { linearIssueTracker } from "./linearIssueTracker";
import type { FeedbackIssue } from "./ports";
import { FailedIssueFiling } from "./ports";

const DESTINATION = {
	teamId: "team",
	stateId: "triage",
	labelIds: ["reported"],
	environmentLabelIds: { development: "env-dev", production: "env-prod" },
	kindLabelIds: {
		broke: "kind-bug",
		"looks-wrong": "kind-data",
		idea: "kind-idea",
	},
};

const ISSUE: FeedbackIssue = {
	title: "[FEEDBACK] An improvement: Dark charts",
	body: "Note\n\n{{screenshot-0}}",
	environment: "development",
	kinds: ["idea", "broke"],
	priority: 2,
	screenshots: [
		{
			fileName: "capture-1.png",
			contentType: "image/png",
			bytes: new ArrayBuffer(4),
		},
	],
};

interface SentRequest {
	url: string;
	body: string;
}

/** A fake Linear: it grants every upload and records each request. */
function fakeLinear(
	createSucceeds = true,
	assetUrl = "https://uploads.example/asset.png",
) {
	const sent: SentRequest[] = [];
	const send: typeof fetch = async (url, init) => {
		const body = typeof init?.body === "string" ? init.body : "";
		sent.push({ url: String(url), body });
		if (String(url).startsWith("https://uploads.example")) {
			return new Response(null, { status: 200 });
		}
		const { query } = JSON.parse(body) as { query: string };
		if (query.includes("fileUpload")) {
			return Response.json({
				data: {
					fileUpload: {
						success: true,
						uploadFile: {
							uploadUrl: "https://uploads.example/put",
							assetUrl,
							headers: [],
						},
					},
				},
			});
		}
		return Response.json({
			data: { issueCreate: { success: createSucceeds } },
		});
	};
	return { sent, send };
}

function createInput(sent: SentRequest[]) {
	const create = sent.find((request) => request.body.includes("issueCreate"));
	return (
		JSON.parse(create?.body ?? "{}") as {
			variables: { input: Record<string, unknown> };
		}
	).variables.input;
}

describe("linearIssueTracker", () => {
	it("should put the image in place of its mark when it files an issue", async () => {
		const { sent, send } = fakeLinear();

		const expectedResult =
			"Note\n\n![Screenshot 1](https://uploads.example/asset.png)";

		await linearIssueTracker("key", DESTINATION, send).fileIssue(ISSUE);
		const result = createInput(sent).description;

		expect(result).toBe(expectedResult);
	});

	it("should keep a dollar pattern of the URL when it puts the image in place", async () => {
		const { sent, send } = fakeLinear(true, "https://uploads.example/$&.png");

		const expectedResult =
			"Note\n\n![Screenshot 1](https://uploads.example/$&.png)";

		await linearIssueTracker("key", DESTINATION, send).fileIssue(ISSUE);
		const result = createInput(sent).description;

		expect(result).toBe(expectedResult);
	});

	it("should add the labels of the environment and each kind when it files an issue", async () => {
		const { sent, send } = fakeLinear();

		const expectedResult = ["reported", "env-dev", "kind-idea", "kind-bug"];

		await linearIssueTracker("key", DESTINATION, send).fileIssue(ISSUE);
		const result = createInput(sent).labelIds;

		expect(result).toEqual(expectedResult);
	});

	it("should send the priority of the issue when it files an issue", async () => {
		const { sent, send } = fakeLinear();

		const expectedResult = 2;

		await linearIssueTracker("key", DESTINATION, send).fileIssue(ISSUE);
		const result = createInput(sent).priority;

		expect(result).toBe(expectedResult);
	});

	it("should throw a failed filing when Linear refuses the issue", async () => {
		const { send } = fakeLinear(false);

		const result = linearIssueTracker("key", DESTINATION, send).fileIssue(
			ISSUE,
		);

		await expect(result).rejects.toBeInstanceOf(FailedIssueFiling);
	});

	it("should name the GraphQL error when Linear answers one", async () => {
		const send: typeof fetch = async () =>
			Response.json(
				{ errors: [{ message: "Authentication required" }] },
				{ status: 400 },
			);

		const expectedResult =
			"[FailedIssueFiling] The issue tracker did not file the report, Reason: 'Authentication required'";

		const result = linearIssueTracker("key", DESTINATION, send).fileIssue(
			ISSUE,
		);

		await expect(result).rejects.toThrow(expectedResult);
	});

	it("should throw a failed filing when the upload of a screenshot fails", async () => {
		const { send: linear } = fakeLinear();
		const send: typeof fetch = async (url, init) =>
			String(url).startsWith("https://uploads.example")
				? new Response(null, { status: 403 })
				: linear(url, init);

		const result = linearIssueTracker("key", DESTINATION, send).fileIssue(
			ISSUE,
		);

		await expect(result).rejects.toBeInstanceOf(FailedIssueFiling);
	});
});
