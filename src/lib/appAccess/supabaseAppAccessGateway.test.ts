import {
	AuthApiError,
	AuthRetryableFetchError,
	AuthSessionMissingError,
} from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { InvalidAppAddress } from "./appAddress";
import { FailedAccessCall, MissingAccessRequest } from "./errors";
import { supabaseAppAccessGateway } from "./supabaseAppAccessGateway";

// The adapter is the one place the vendor is named, so its test mocks the vendor
// module directly (the interim seam TESTING.md allows for vendor-coupled code).
const oauth = vi.hoisted(() => ({
	getAuthorizationDetails: vi.fn(),
	approveAuthorization: vi.fn(),
	denyAuthorization: vi.fn(),
}));

vi.mock("../supabase", () => ({ supabase: { auth: { oauth } } }));

const RETURN_URL = "https://claude.ai/callback?code=abc";

function answerWithDetails(name: string, redirectUri = "https://claude.ai/cb") {
	oauth.getAuthorizationDetails.mockResolvedValue({
		data: {
			authorization_id: "request-1",
			redirect_uri: redirectUri,
			client: { id: "app-1", name, uri: "", logo_uri: "" },
			user: { id: "user-1", email: "investor@arkadic.test" },
			scope: "email",
		},
		error: null,
	});
}

/** Reads the request, and returns the name of the app. */
async function readName(): Promise<string | null | undefined> {
	const answer = await supabaseAppAccessGateway().readRequest("request-1");
	return answer.status === "open" ? answer.request.appName : undefined;
}

beforeEach(() => {
	vi.clearAllMocks();
});

describe("supabaseAppAccessGateway", () => {
	it("should resolve the name and the host when the request waits for an answer", async () => {
		answerWithDetails("Claude");

		const expectedResult = { name: "Claude", host: "claude.ai" };

		const answer = await supabaseAppAccessGateway().readRequest("request-1");
		const result = answer.status === "open" && {
			name: answer.request.appName,
			host: answer.request.returnAddress.host,
		};

		expect(result).toEqual(expectedResult);
	});

	it.each([
		["it has invisible characters", "Cla\u202Eude\u200B AI ", "Claude AI"],
		["it is empty", " \u200B ", null],
	])(
		"should clean the name when %s",
		async (_condition, name, expectedResult) => {
			answerWithDetails(name);

			const result = await readName();

			expect(result).toBe(expectedResult);
		},
	);

	it("should resolve the address of the app when the user allowed the app before", async () => {
		oauth.getAuthorizationDetails.mockResolvedValue({
			data: { redirect_url: RETURN_URL },
			error: null,
		});

		const expectedResult = RETURN_URL;

		const answer = await supabaseAppAccessGateway().readRequest("request-1");
		const result = answer.status === "allowed" && answer.returnTo.value;

		expect(result).toBe(expectedResult);
	});

	it("should reject the request when the site does not open the address of the app", async () => {
		answerWithDetails("Claude", "javascript:alert(1)");

		const expectedResult = InvalidAppAddress;

		const result = supabaseAppAccessGateway().readRequest("request-1");

		await expect(result).rejects.toThrow(expectedResult);
	});

	it.each([
		["allow", oauth.approveAuthorization],
		["refuse", oauth.denyAuthorization],
	] as const)(
		"should leave the navigation to the caller when the user picks %s",
		async (method, call) => {
			call.mockResolvedValue({
				data: { redirect_url: RETURN_URL },
				error: null,
			});

			const expectedResult = {
				address: RETURN_URL,
				args: ["request-1", { skipBrowserRedirect: true }],
			};

			const address = await supabaseAppAccessGateway()[method]("request-1");
			const result = { address: address.value, args: call.mock.calls[0] };

			expect(result).toEqual(expectedResult);
		},
	);

	it.each([
		[
			"the request is unknown",
			new AuthApiError("not found", 404, "oauth_authorization_not_found"),
			MissingAccessRequest,
		],
		[
			"the request is used",
			new AuthApiError("no longer pending", 400, "validation_failed"),
			MissingAccessRequest,
		],
		[
			"the network is missing",
			new AuthRetryableFetchError("Failed to fetch", 0),
			FailedAccessCall,
		],
		["nobody is signed in", new AuthSessionMissingError(), FailedAccessCall],
	])(
		"should name the failure when %s",
		async (_condition, error, expectedResult) => {
			oauth.approveAuthorization.mockResolvedValue({ data: null, error });

			const result = supabaseAppAccessGateway().allow("request-1");

			await expect(result).rejects.toThrow(expectedResult);
		},
	);
});
