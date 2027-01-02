import { afterEach, describe, expect, it, vi } from "vitest";

import { supabaseConfig } from "./supabaseConfig";

describe("supabaseConfig", () => {
	afterEach(() => {
		vi.stubEnv("VITE_SUPABASE_URL", "https://stub.supabase.co");
		vi.stubEnv("VITE_SUPABASE_ANON_KEY", "stub-anon-key");
	});

	it.each(["VITE_SUPABASE_URL", "VITE_SUPABASE_ANON_KEY"])(
		"should name both variables when %s is missing",
		(name) => {
			vi.stubEnv(name, "");

			const expectedResult = /VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY/;

			const result = supabaseConfig;

			expect(result).toThrow(expectedResult);
		},
	);
});
