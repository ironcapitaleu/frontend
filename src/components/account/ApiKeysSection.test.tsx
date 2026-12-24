import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { FailedApiKeyRequest } from "../../lib/apiKeys/errors";
import type { ApiKeyGateway } from "../../lib/apiKeys/gateway";
import { inMemoryApiKeys } from "../../test/fixtures/apiKeys/in-memory";
import { fakeActiveKey } from "../../test/fixtures/apiKeys/keys";
import { render, screen } from "../../test/render";
import { ApiKeysSection } from "./ApiKeysSection";

describe("ApiKeysSection", () => {
	it.each([
		["1 active key.", null],
		["1 of 5 active keys.", 5],
	])("should write %j when the limit is %j", async (text, maxActive) => {
		const expectedResult = text;

		render(
			<ApiKeysSection gateway={inMemoryApiKeys([fakeActiveKey], maxActive)} />,
		);
		const result = await screen.findByText(/To replace a key/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should show the keys when the user tries again after a failed load", async () => {
		const working = inMemoryApiKeys([fakeActiveKey]);
		let loads = 0;
		const gateway: ApiKeyGateway = {
			...working,
			listKeys: async () => {
				loads += 1;
				if (loads === 1) throw new FailedApiKeyRequest();
				return working.listKeys();
			},
		};
		render(<ApiKeysSection gateway={gateway} />);

		const expectedResult = "Data export";

		await userEvent
			.setup()
			.click(await screen.findByRole("button", { name: "Try again" }));
		const result = await screen.findByRole("table");

		expect(result).toHaveTextContent(expectedResult);
	});
});
