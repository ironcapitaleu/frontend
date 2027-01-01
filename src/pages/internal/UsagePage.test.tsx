import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it } from "vitest";

import App from "../../App";
import { loadEveryPage } from "../../lib/pages/pageOnDemand";
import { alwaysAuthenticatedAuth } from "../../test/fixtures/auth/always-authenticated";
import { render, screen } from "../../test/render";

// The app loads the code of a page when it opens. The tests read the page at once.
beforeAll(loadEveryPage);

describe("UsagePage", () => {
	it("should show the API calls when the signed-in user opens the usage tab", async () => {
		render(<App />, {
			gateway: alwaysAuthenticatedAuth(),
			initialEntries: ["/account/profile"],
		});

		const expectedResult = "Last 30 days";

		await userEvent
			.setup()
			.click(await screen.findByRole("link", { name: "Usage" }));
		const result = await screen.findByRole("heading", { name: "Last 30 days" });

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should lead to the profile when the site has no API", async () => {
		render(<App />, {
			gateway: alwaysAuthenticatedAuth(),
			apiKeyGateway: null,
			usageGateway: null,
			initialEntries: ["/account/usage"],
		});

		const expectedResult = "Sessions";

		const result = await screen.findByRole("heading", { name: "Sessions" });

		expect(result).toHaveTextContent(expectedResult);
	});
});
