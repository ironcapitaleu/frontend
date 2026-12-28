import {
	AuthError,
	AuthRetryableFetchError,
	type Session,
} from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Email } from "../domain/email";
import { FailedAuthRequest, InvalidSignInCode } from "./errors";
import type { AuthUser } from "./gateway";
import {
	supabaseAccessToken,
	supabaseAuthGateway,
} from "./supabaseAuthGateway";

// The adapter is the one place the vendor is named, so its test mocks the vendor
// module directly (the interim seam TESTING.md allows for vendor-coupled code)
// and asserts the port output the adapter maps the vendor result onto.
const auth = vi.hoisted(() => ({
	getSession: vi.fn(),
	getUser: vi.fn(),
	linkIdentity: vi.fn(),
	onAuthStateChange: vi.fn(),
	signInWithOAuth: vi.fn(),
	signInWithOtp: vi.fn(),
	signOut: vi.fn(),
	unlinkIdentity: vi.fn(),
	updateUser: vi.fn(),
	verifyOtp: vi.fn(),
}));

vi.mock("../supabase", () => ({ supabase: { auth } }));

const EMAIL_IDENTITY = {
	identity_id: "email-1",
	provider: "email",
	identity_data: { email: "investor@arkadic.test" },
};
const GOOGLE_IDENTITY = {
	identity_id: "google-1",
	provider: "google",
	identity_data: { email: "investor@arkadic.test" },
};

/** Lets the auth server answer with a user who has these `identities`. */
function answerWithIdentities(identities: unknown[]) {
	auth.getUser.mockResolvedValue({
		data: {
			user: { id: "user-1", email: "investor@arkadic.test", identities },
		},
		error: null,
	});
}

beforeEach(() => {
	vi.clearAllMocks();
});

describe("supabaseAuthGateway", () => {
	describe("getCurrentUser", () => {
		it("should return the mapped user when the auth server confirms a signed-in user", async () => {
			auth.getUser.mockResolvedValue({
				data: { user: { id: "user-1", email: "investor@arkadic.test" } },
			});

			const expectedResult = {
				id: "user-1",
				email: "investor@arkadic.test",
			};

			const result = await supabaseAuthGateway().getCurrentUser();

			expect(result).toEqual(expectedResult);
		});

		it("should return the user of the stored session when the auth server does not answer", async () => {
			auth.getUser.mockResolvedValue({
				data: { user: null },
				error: new AuthRetryableFetchError("Failed to fetch", 0),
			});
			auth.getSession.mockResolvedValue({
				data: {
					session: { user: { id: "user-1", email: "investor@arkadic.test" } },
				},
				error: null,
			});

			const expectedResult = { id: "user-1", email: "investor@arkadic.test" };

			const result = await supabaseAuthGateway().getCurrentUser();

			expect(result).toEqual(expectedResult);
		});

		it("should reject with FailedAuthRequest when neither the auth server answers nor the session can be read", async () => {
			const error = new AuthRetryableFetchError("Failed to fetch", 0);
			auth.getUser.mockResolvedValue({ data: { user: null }, error });
			auth.getSession.mockResolvedValue({ data: { session: null }, error });

			const result = await supabaseAuthGateway()
				.getCurrentUser()
				.catch((failure: unknown) => failure);

			expect(result).toBeInstanceOf(FailedAuthRequest);
		});

		it("should return null when the auth server rejects the token", async () => {
			auth.getUser.mockResolvedValue({
				data: { user: null },
				error: new AuthError("invalid JWT", 403, "bad_jwt"),
			});
			auth.getSession.mockResolvedValue({
				data: {
					session: { user: { id: "user-1", email: "investor@arkadic.test" } },
				},
				error: null,
			});

			const expectedResult = null;

			const result = await supabaseAuthGateway().getCurrentUser();

			expect(result).toBe(expectedResult);
		});

		it("should return null when the auth server reports no signed-in user", async () => {
			auth.getUser.mockResolvedValue({ data: { user: null } });

			const expectedResult = null;

			const result = await supabaseAuthGateway().getCurrentUser();

			expect(result).toBe(expectedResult);
		});
	});

	describe("sendSignInCode", () => {
		it("should ask the vendor to create the user when sending the sign-in code", async () => {
			auth.signInWithOtp.mockResolvedValue({ error: null });
			const email = Email.parse("you@example.com");

			const expectedArgs = {
				email: "you@example.com",
				options: { shouldCreateUser: true },
			};

			await supabaseAuthGateway().sendSignInCode(email);

			expect(auth.signInWithOtp).toHaveBeenCalledWith(expectedArgs);
		});

		it("should map the vendor error to FailedAuthRequest when the vendor rejects the request", async () => {
			auth.signInWithOtp.mockResolvedValue({
				error: new AuthError(
					"For security purposes, you can only request this after 59 seconds.",
					429,
					"over_email_send_rate_limit",
				),
			});
			const email = Email.parse("you@example.com");

			const result = (await supabaseAuthGateway().sendSignInCode(email)).error;

			expect(result).toBeInstanceOf(FailedAuthRequest);
		});
	});

	describe("verifySignInCode", () => {
		it("should forward the email and the code with the email type when verifying a code", async () => {
			auth.verifyOtp.mockResolvedValue({ error: null });
			const email = Email.parse("you@example.com");

			const expectedArgs = {
				email: "you@example.com",
				token: "123456",
				type: "email",
			};

			await supabaseAuthGateway().verifySignInCode(email, "123456");

			expect(auth.verifyOtp).toHaveBeenCalledWith(expectedArgs);
		});

		it("should map the vendor error to InvalidSignInCode when the code is rejected", async () => {
			auth.verifyOtp.mockResolvedValue({
				error: new AuthError(
					"Token has expired or is invalid",
					403,
					"otp_expired",
				),
			});
			const email = Email.parse("you@example.com");

			const result = (
				await supabaseAuthGateway().verifySignInCode(email, "000000")
			).error;

			expect(result).toBeInstanceOf(InvalidSignInCode);
		});
	});

	describe("verifySignInLink", () => {
		it("should forward the token hash with the email type when verifying a link", async () => {
			auth.verifyOtp.mockResolvedValue({ error: null });

			const expectedArgs = { token_hash: "abc123", type: "email" };

			await supabaseAuthGateway().verifySignInLink("abc123");

			expect(auth.verifyOtp).toHaveBeenCalledWith(expectedArgs);
		});

		it("should resolve a null error when the link is accepted", async () => {
			auth.verifyOtp.mockResolvedValue({ error: null });

			const expectedResult = null;

			const result = (await supabaseAuthGateway().verifySignInLink("abc123"))
				.error;

			expect(result).toBe(expectedResult);
		});
	});

	describe("signInWithProvider", () => {
		it("should forward the provider and the return URL when signing in with a provider", async () => {
			auth.signInWithOAuth.mockResolvedValue({ error: null });

			const expectedArgs = {
				provider: "github",
				options: { redirectTo: "http://127.0.0.1:3000/login" },
			};

			await supabaseAuthGateway().signInWithProvider(
				"github",
				"http://127.0.0.1:3000/login",
			);

			expect(auth.signInWithOAuth).toHaveBeenCalledWith(expectedArgs);
		});
	});

	describe("signOut", () => {
		it("should resolve a null error when sign-out succeeds", async () => {
			auth.signOut.mockResolvedValue({ error: null });

			const expectedResult = null;

			const result = (await supabaseAuthGateway().signOut()).error;

			expect(result).toBe(expectedResult);
		});

		it("should keep the other devices signed in when the user signs out", async () => {
			auth.signOut.mockResolvedValue({ error: null });

			const expectedArgs = { scope: "local" };

			await supabaseAuthGateway().signOut();

			expect(auth.signOut).toHaveBeenCalledWith(expectedArgs);
		});

		it("should resolve a null error when the server call fails but the session of this device is gone", async () => {
			auth.signOut.mockResolvedValue({
				error: new AuthError("Service down", 503, "unexpected_failure"),
			});
			auth.getSession.mockResolvedValue({
				data: { session: null },
				error: null,
			});

			const expectedResult = null;

			const result = (await supabaseAuthGateway().signOut()).error;

			expect(result).toBe(expectedResult);
		});

		it("should map the vendor error to FailedAuthRequest when the sign-out fails and the session stays", async () => {
			auth.signOut.mockResolvedValue({
				error: new AuthError("Service down", 503, "over_request_rate_limit"),
			});
			auth.getSession.mockResolvedValue({
				data: { session: { access_token: "token" } },
				error: null,
			});

			const result = (await supabaseAuthGateway().signOut()).error;

			expect(result).toBeInstanceOf(FailedAuthRequest);
		});

		it("should map the vendor error to FailedAuthRequest when the sign-out fails and the session cannot be read", async () => {
			const vendorError = new AuthError("Down", 503, "unexpected_failure");
			auth.signOut.mockResolvedValue({ error: vendorError });
			auth.getSession.mockResolvedValue({
				data: { session: null },
				error: vendorError,
			});

			const result = (await supabaseAuthGateway().signOut()).error;

			expect(result).toBeInstanceOf(FailedAuthRequest);
		});
	});

	describe("signOutEverywhere", () => {
		it("should sign out every device when the session of this device is valid", async () => {
			auth.getUser.mockResolvedValue({ data: { user: {} }, error: null });
			auth.signOut.mockResolvedValue({ error: null });

			const expectedArgs = { scope: "global" };

			await supabaseAuthGateway().signOutEverywhere();

			expect(auth.signOut).toHaveBeenCalledWith(expectedArgs);
		});

		it("should report a failure when the server no longer knows the session of this device", async () => {
			auth.getUser.mockResolvedValue({
				data: { user: null },
				error: new AuthError("Session not found", 403, "session_not_found"),
			});
			auth.signOut.mockResolvedValue({ error: null });

			const result = (await supabaseAuthGateway().signOutEverywhere()).error;

			expect(result).toBeInstanceOf(FailedAuthRequest);
		});

		it("should report a failure when the sign-out fails", async () => {
			auth.getUser.mockResolvedValue({ data: { user: {} }, error: null });
			auth.signOut.mockResolvedValue({
				error: new AuthError("Service down", 503, "unexpected_failure"),
			});

			const result = (await supabaseAuthGateway().signOutEverywhere()).error;

			expect(result).toBeInstanceOf(FailedAuthRequest);
		});
	});

	describe("sendEmailChangeCode", () => {
		it("should ask Supabase for the new email when sending a code", async () => {
			auth.updateUser.mockResolvedValue({ error: null });
			const newEmail = Email.parse("new@example.com");

			const expectedArgs = { email: "new@example.com" };

			await supabaseAuthGateway().sendEmailChangeCode(newEmail);

			expect(auth.updateUser).toHaveBeenCalledWith(expectedArgs);
		});

		it("should report no error when Supabase accepts the new email", async () => {
			auth.updateUser.mockResolvedValue({ error: null });
			const newEmail = Email.parse("new@example.com");

			const expectedResult = { error: null };

			const result = await supabaseAuthGateway().sendEmailChangeCode(newEmail);

			expect(result).toEqual(expectedResult);
		});

		it("should report a failure when another account has the email", async () => {
			auth.updateUser.mockResolvedValue({
				error: new AuthError(
					"A user with this email address has already been registered",
					422,
					"email_exists",
				),
			});
			const newEmail = Email.parse("new@example.com");

			const result = (await supabaseAuthGateway().sendEmailChangeCode(newEmail))
				.error;

			expect(result).toBeInstanceOf(FailedAuthRequest);
		});
	});

	describe("confirmEmailChange", () => {
		it("should forward the new email and the code with the email change type when confirming", async () => {
			auth.verifyOtp.mockResolvedValue({ data: { user: {} }, error: null });
			const newEmail = Email.parse("new@example.com");

			const expectedArgs = {
				email: "new@example.com",
				token: "123456",
				type: "email_change",
			};

			await supabaseAuthGateway().confirmEmailChange(newEmail, "123456");

			expect(auth.verifyOtp).toHaveBeenCalledWith(expectedArgs);
		});

		it("should report no error when Supabase returns the changed user", async () => {
			auth.verifyOtp.mockResolvedValue({ data: { user: {} }, error: null });
			const newEmail = Email.parse("new@example.com");

			const expectedResult = { error: null };

			const result = await supabaseAuthGateway().confirmEmailChange(
				newEmail,
				"123456",
			);

			expect(result).toEqual(expectedResult);
		});

		it("should map the vendor error to InvalidSignInCode when the code is rejected", async () => {
			auth.verifyOtp.mockResolvedValue({
				data: { user: null },
				error: new AuthError(
					"Token has expired or is invalid",
					403,
					"otp_expired",
				),
			});
			const newEmail = Email.parse("new@example.com");

			const result = (
				await supabaseAuthGateway().confirmEmailChange(newEmail, "000000")
			).error;

			expect(result).toBeInstanceOf(InvalidSignInCode);
		});

		it("should report a failure when the old address must confirm too", async () => {
			auth.verifyOtp.mockResolvedValue({ data: { user: null }, error: null });
			const newEmail = Email.parse("new@example.com");

			const expectedResult = new FailedAuthRequest(
				"Your old address must confirm too.",
			);

			const result = (
				await supabaseAuthGateway().confirmEmailChange(newEmail, "123456")
			).error;

			expect(result).toEqual(expectedResult);
		});
	});

	describe("getProviderConnections", () => {
		it("should list the provider accounts when the auth server answers", async () => {
			answerWithIdentities([EMAIL_IDENTITY, GOOGLE_IDENTITY]);

			const expectedResult = [
				{
					id: "google-1",
					provider: "google",
					email: "investor@arkadic.test",
					removable: true,
				},
			];

			const result = await supabaseAuthGateway().getProviderConnections();

			expect(result).toEqual(expectedResult);
		});

		it("should reject with a FailedAuthRequest when the auth server does not answer", async () => {
			auth.getUser.mockResolvedValue({
				data: { user: null },
				error: new AuthRetryableFetchError("Failed to fetch", 0),
			});

			const expectedResult = new FailedAuthRequest();

			const result = supabaseAuthGateway().getProviderConnections();

			await expect(result).rejects.toEqual(expectedResult);
		});
	});

	describe("connectProvider", () => {
		it("should forward the provider and the return URL when connecting", async () => {
			auth.linkIdentity.mockResolvedValue({ error: null });

			const expectedArgs = {
				provider: "github",
				options: { redirectTo: "https://arkadic.test/account" },
			};

			await supabaseAuthGateway().connectProvider(
				"github",
				"https://arkadic.test/account",
			);

			expect(auth.linkIdentity).toHaveBeenCalledWith(expectedArgs);
		});

		it("should report a failure when the auth server does not allow the connection", async () => {
			auth.linkIdentity.mockResolvedValue({
				error: new AuthError("Manual linking is disabled", 404),
			});

			const expectedResult = new FailedAuthRequest(
				"Manual linking is disabled",
			);

			const result = (
				await supabaseAuthGateway().connectProvider(
					"github",
					"https://arkadic.test/account",
				)
			).error;

			expect(result).toEqual(expectedResult);
		});
	});

	describe("disconnectProvider", () => {
		it("should remove the identity with the id when it is removable", async () => {
			answerWithIdentities([EMAIL_IDENTITY, GOOGLE_IDENTITY]);
			auth.unlinkIdentity.mockResolvedValue({ error: null });

			const expectedResult = [[GOOGLE_IDENTITY]];

			await supabaseAuthGateway().disconnectProvider("google-1");
			const result = auth.unlinkIdentity.mock.calls;

			expect(result).toEqual(expectedResult);
		});

		it("should return no error when the auth server removed the identity", async () => {
			answerWithIdentities([EMAIL_IDENTITY, GOOGLE_IDENTITY]);
			auth.unlinkIdentity.mockResolvedValue({ error: null });

			const expectedResult = { error: null };

			const result = await supabaseAuthGateway().disconnectProvider("google-1");

			expect(result).toEqual(expectedResult);
		});

		it("should report a failure when the auth server keeps the identity", async () => {
			answerWithIdentities([EMAIL_IDENTITY, GOOGLE_IDENTITY]);
			auth.unlinkIdentity.mockResolvedValue({
				error: new AuthError("Database error deleting identity", 500),
			});

			const expectedResult = new FailedAuthRequest(
				"Database error deleting identity",
			);

			const result = (
				await supabaseAuthGateway().disconnectProvider("google-1")
			).error;

			expect(result).toEqual(expectedResult);
		});

		it("should report a failure when the auth server does not confirm the user", async () => {
			auth.getUser.mockResolvedValue({
				data: { user: null },
				error: new AuthRetryableFetchError("Failed to fetch", 0),
			});

			const expectedResult = new FailedAuthRequest();

			const result = (
				await supabaseAuthGateway().disconnectProvider("google-1")
			).error;

			expect(result).toEqual(expectedResult);
		});

		it.each([
			{
				situation: "it is the last identity",
				id: "google-1",
				identities: [GOOGLE_IDENTITY],
			},
			{
				situation: "the id is unknown",
				id: "google-1",
				identities: [EMAIL_IDENTITY],
			},
			{
				situation: "the id is the email identity",
				id: "email-1",
				identities: [EMAIL_IDENTITY, GOOGLE_IDENTITY],
			},
		])(
			"should not ask the auth server to remove the account when $situation",
			async ({ id, identities }) => {
				answerWithIdentities(identities);

				const expectedResult = 0;

				await supabaseAuthGateway().disconnectProvider(id);
				const result = auth.unlinkIdentity.mock.calls.length;

				expect(result).toBe(expectedResult);
			},
		);

		it("should report a failure when the account is not removable", async () => {
			answerWithIdentities([GOOGLE_IDENTITY]);

			const expectedResult = new FailedAuthRequest(
				"This account cannot be disconnected.",
			);

			const result = (
				await supabaseAuthGateway().disconnectProvider("google-1")
			).error;

			expect(result).toEqual(expectedResult);
		});
	});

	describe("onUserChange", () => {
		it("should pass the mapped user to the listener when the vendor emits a session with a user", () => {
			let vendorCallback: (event: string, session: Session | null) => void =
				() => {};
			auth.onAuthStateChange.mockImplementation((callback) => {
				vendorCallback = callback;
				return { data: { subscription: { unsubscribe: vi.fn() } } };
			});
			const received: (AuthUser | null)[] = [];
			supabaseAuthGateway().onUserChange((user) => received.push(user));

			const expectedResult = {
				id: "user-1",
				email: "investor@arkadic.test",
			};

			vendorCallback("SIGNED_IN", {
				user: { id: "user-1", email: "investor@arkadic.test" },
			} as unknown as Session);
			const result = received[0];

			expect(result).toEqual(expectedResult);
		});

		it("should pass null to the listener when the vendor emits a null session", () => {
			let vendorCallback: (event: string, session: Session | null) => void =
				() => {};
			auth.onAuthStateChange.mockImplementation((callback) => {
				vendorCallback = callback;
				return { data: { subscription: { unsubscribe: vi.fn() } } };
			});
			const received: (AuthUser | null)[] = [];
			supabaseAuthGateway().onUserChange((user) => received.push(user));

			const expectedResult = null;

			vendorCallback("SIGNED_OUT", null);
			const result = received[0];

			expect(result).toBe(expectedResult);
		});

		it("should unsubscribe from the vendor subscription when the teardown runs", () => {
			const unsubscribe = vi.fn();
			auth.onAuthStateChange.mockReturnValue({
				data: { subscription: { unsubscribe } },
			});
			const teardown = supabaseAuthGateway().onUserChange(() => {});

			const expectedResult = 1;

			teardown();
			const result = unsubscribe.mock.calls.length;

			expect(result).toBe(expectedResult);
		});
	});
});

describe("supabaseAccessToken", () => {
	it.each([
		["a user is signed in", { access_token: "access-token" }, "access-token"],
		["nobody is signed in", null, null],
	])(
		"should resolve the token of the session when %s",
		async (_condition, session, expectedResult) => {
			auth.getSession.mockResolvedValue({ data: { session }, error: null });

			const result = await supabaseAccessToken();

			expect(result).toBe(expectedResult);
		},
	);

	it("should reject with an auth failure when Supabase cannot get a new token", async () => {
		auth.getSession.mockResolvedValue({
			data: { session: null },
			error: new AuthRetryableFetchError("Failed to fetch", 0),
		});

		const expectedResult = FailedAuthRequest;

		const result = await supabaseAccessToken().catch((error) => error);

		expect(result).toBeInstanceOf(expectedResult);
	});
});
