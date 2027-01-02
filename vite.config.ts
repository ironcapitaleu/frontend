/// <reference types="vitest/config" />
import path from "node:path";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vite";

import { StoryCountSequencer } from "./scripts/test-shards/StoryCountSequencer";

const dirname =
	typeof __dirname !== "undefined"
		? __dirname
		: path.dirname(fileURLToPath(import.meta.url));

// https://vite.dev/config/
// More info at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon
export default defineConfig({
	plugins: [react(), tailwindcss()],
	resolve: {
		alias: {
			"@": path.resolve(dirname, "./src"),
		},
	},
	// `scripts/public-pages.mjs` reads the manifest to find the code of a page.
	build: {
		manifest: true,
		// `companyAhead.ts` is an entry of its own, so it is small and runs before the app is there.
		rolldownOptions: { input: ["index.html", "src/companyAhead.ts"] },
	},
	test: {
		// `--shard` splits the story files by their number of stories.
		sequence: { sequencer: StoryCountSequencer },
		coverage: {
			provider: "v8",
			reporter: ["text", "json", "html"],
			include: ["src/**/*.{ts,tsx}"],
			exclude: [
				"src/**/*.test.{ts,tsx}",
				"src/**/*.stories.{ts,tsx}",
				"src/test/**",
			],
			// The coverage gate. These floors measure layer 1 only — `test:ci`
			// runs the `unit` project, so `ui/*` primitives covered by Storybook
			// play tests count as uncovered here and hold the global numbers
			// down. The floors keep a margin of about 2 points under the baseline
			// measured on 2026-09-26. TESTING.md §7 holds the baseline and what the
			// margin absorbs, and `npm run check:coverage-doc` fails when its table
			// disagrees with these floors. Ratchet them upward as coverage grows —
			// never downward to make a red build pass.
			thresholds: {
				statements: 82,
				branches: 77,
				functions: 79,
				lines: 82,
			},
		},
		projects: [
			{
				extends: true,
				test: {
					name: "unit",
					include: [
						"src/**/*.test.{ts,tsx}",
						"functions/**/*.test.ts",
						"scripts/**/*.test.{mjs,ts}",
					],
					environment: "jsdom",
					setupFiles: ["./src/test/setup.ts"],
					globals: true,
				},
			},
			{
				extends: true,
				plugins: [
					// The plugin will run tests for the stories defined in your Storybook config
					// See options at: https://storybook.js.org/docs/next/writing-tests/integrations/vitest-addon#storybooktest
					storybookTest({
						configDir: path.join(dirname, ".storybook"),
					}),
				],
				// Storybook's test addon sets each story's viewport through
				// `@vitest/browser/context`, a path Vitest 5 serves as
				// `vitest/browser`. Without this alias the import fails, the addon
				// skips the resize, and every story runs at Vitest's 414 px default.
				resolve: {
					alias: { "@vitest/browser/context": "vitest/browser" },
				},
				test: {
					name: "storybook",
					browser: {
						enabled: true,
						headless: true,
						provider: playwright({}),
						instances: [
							{
								browser: "chromium",
							},
						],
					},
					setupFiles: [".storybook/vitest.setup.ts"],
				},
			},
		],
	},
});
