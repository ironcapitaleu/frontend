// Registers the jest-dom matchers on Vitest's expect and declares their types.
import "@testing-library/jest-dom/vitest";
import { beforeAll, vi } from "vitest";

import { loadEveryPage } from "../lib/pages/pageOnDemand";

// Supabase reads these at module load and throws when they are absent. Stub them
// on `import.meta.env` so the real client (and its gateway adapter) can be
// imported in tests; the fakes injected via the custom render mean no test ever
// actually talks to Supabase.
vi.stubEnv("VITE_SUPABASE_URL", "https://stub.supabase.co");
vi.stubEnv("VITE_SUPABASE_ANON_KEY", "stub-anon-key");

// A test file of the Pages Functions runs in the Node environment, which has no
// DOM. The stubs below only patch the jsdom environment.
if (typeof window !== "undefined") {
	// jsdom implements neither pointer capture nor scrollIntoView, both of which
	// Radix primitives (Select, …) call while opening. Stub them so those
	// components can be driven with user-event exactly as in a real browser.
	Element.prototype.hasPointerCapture = vi.fn(() => false);
	Element.prototype.setPointerCapture = vi.fn();
	Element.prototype.releasePointerCapture = vi.fn();
	Element.prototype.scrollIntoView = vi.fn();

	// jsdom does not implement window.scrollTo.
	window.scrollTo = vi.fn();

	// jsdom does not implement window.matchMedia — provide a no-op stub
	Object.defineProperty(window, "matchMedia", {
		writable: true,
		value: vi.fn((query: string) => ({
			matches: false,
			media: query,
			onchange: null,
			addListener: vi.fn(),
			removeListener: vi.fn(),
			addEventListener: vi.fn(),
			removeEventListener: vi.fn(),
			dispatchEvent: vi.fn(),
		})),
	});

	// jsdom does not implement object URLs. The stub hands out one fixed URL.
	URL.createObjectURL = vi.fn(() => "blob:stub");
	URL.revokeObjectURL = vi.fn();

	// jsdom does not implement ResizeObserver. The stub never reports a resize.
	globalThis.ResizeObserver = class {
		observe() {}
		unobserve() {}
		disconnect() {}
	};
}

// A test reads a chart right after the render, so the code that a test file can load on demand is there
// before its first test.
beforeAll(loadEveryPage);
