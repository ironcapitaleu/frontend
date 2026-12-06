import * as a11yAddonAnnotations from "@storybook/addon-a11y/preview";
import { setProjectAnnotations } from "@storybook/react-vite";
import { afterEach, beforeEach, vi } from "vitest";
import { GOLD_FILES_URL } from "../src/lib/company/fileCompanySource";
import * as projectAnnotations from "./preview";

// Supabase reads these at module load and throws when they are absent, so any
// story that imports app code touching the auth context (LoginPage) fails to
// import without them. Stub them the same way the unit setup does. The stories
// inject fake gateways, so no story ever reaches Supabase.
vi.stubEnv("VITE_SUPABASE_URL", "https://stub.supabase.co");
vi.stubEnv("VITE_SUPABASE_ANON_KEY", "stub-anon-key");

/** The path prefix of every gold-file request. */
const GOLD_FILES_PATH = `${GOLD_FILES_URL}/`;

/** A story requested a gold file, so it reached a real file adapter. */
class UnexpectedGoldFileRequest extends Error {
	readonly path: string;

	constructor(path: string) {
		super(
			`[UnexpectedGoldFileRequest] A story requested a gold file instead of a fake source, Reason: '${path}'`,
		);
		this.name = "UnexpectedGoldFileRequest";
		this.path = path;
	}
}

/** The gold-file requests of the running story. */
const goldFileRequests: string[] = [];

/** Returns the path of a fetch input, resolved against the page URL. */
function requestPath(input: RequestInfo | URL): string {
	const url = input instanceof Request ? input.url : input.toString();
	return new URL(url, window.location.href).pathname;
}

// A story injects fake sources. A source prop it leaves out falls back to a
// real file adapter, which reads the gold files under `GOLD_FILES_URL`. Such a
// request rejects, and the story fails after its render, so the gap shows even
// when the component catches the rejection and renders an error state.
const realFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = (input, init) => {
	const path = requestPath(input);
	if (!path.startsWith(GOLD_FILES_PATH)) {
		return realFetch(input, init);
	}
	goldFileRequests.push(path);
	return Promise.reject(new UnexpectedGoldFileRequest(path));
};

beforeEach(() => {
	goldFileRequests.length = 0;
});

afterEach(() => {
	const [firstRequest] = goldFileRequests;
	if (firstRequest !== undefined) {
		throw new UnexpectedGoldFileRequest(firstRequest);
	}
});

// This is an important step to apply the right configuration when testing your stories.
// More info at: https://storybook.js.org/docs/api/portable-stories/portable-stories-vitest#setprojectannotations
setProjectAnnotations([a11yAddonAnnotations, projectAnnotations]);
