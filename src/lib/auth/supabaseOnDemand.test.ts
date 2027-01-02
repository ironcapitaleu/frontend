import { afterEach, describe, expect, it, vi } from "vitest";

import { FailedAccessCall } from "../appAccess/errors";
import {
	supabaseAppAccessOnDemand,
	supabaseAuthOnDemand,
} from "./supabaseOnDemand";

afterEach(() => {
	vi.stubEnv("VITE_SUPABASE_URL", "https://stub.supabase.co");
	vi.stubEnv("VITE_SUPABASE_ANON_KEY", "stub-anon-key");
});

describe("supabaseAuthOnDemand", () => {
	it("should name the variables when the address of Supabase is missing", () => {
		vi.stubEnv("VITE_SUPABASE_URL", "");
		const gateway = supabaseAuthOnDemand();

		const expectedResult = /VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY/;

		const result = () => gateway.onUserChange(() => {});

		expect(result).toThrow(expectedResult);
	});
});

describe("supabaseAppAccessOnDemand", () => {
	it("should reject with a FailedAccessCall when the code does not load", async () => {
		// The module of the client throws during its import when a variable is missing.
		vi.stubEnv("VITE_SUPABASE_ANON_KEY", "");

		const expectedResult = FailedAccessCall;

		const result = await supabaseAppAccessOnDemand()
			.readRequest("request-1")
			.catch((error) => error);

		expect(result).toBeInstanceOf(expectedResult);
	});
});
