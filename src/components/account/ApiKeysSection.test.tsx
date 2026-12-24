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

	it("should move the key to the revoked keys when the user confirms the revocation", async () => {
		render(<ApiKeysSection gateway={inMemoryApiKeys([fakeActiveKey])} />);
		const user = userEvent.setup();
		await user.click(
			await screen.findByRole("button", { name: "Revoke Data export" }),
		);

		const expectedResult = "Show 1 revoked key";

		await user.click(screen.getByRole("button", { name: "Revoke key" }));
		const result = await screen.findByText(/^Show/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should say that the list is not up to date when the load after a revocation fails", async () => {
		const working = inMemoryApiKeys([fakeActiveKey]);
		let loads = 0;
		const gateway: ApiKeyGateway = {
			...working,
			listKeys: async () => {
				loads += 1;
				if (loads > 1) throw new FailedApiKeyRequest();
				return working.listKeys();
			},
		};
		render(<ApiKeysSection gateway={gateway} />);
		const user = userEvent.setup();
		await user.click(
			await screen.findByRole("button", { name: "Revoke Data export" }),
		);

		const expectedResult = "This list is not up to date";

		await user.click(screen.getByRole("button", { name: "Revoke key" }));
		const result = await screen.findByText(/^This list/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should keep the dialog open when the user presses Escape during the revocation", async () => {
		const gateway: ApiKeyGateway = {
			...inMemoryApiKeys([fakeActiveKey]),
			revokeKey: () => new Promise(() => {}),
		};
		render(<ApiKeysSection gateway={gateway} />);
		const user = userEvent.setup();
		await user.click(
			await screen.findByRole("button", { name: "Revoke Data export" }),
		);
		await user.click(screen.getByRole("button", { name: "Revoke key" }));

		const expectedResult = "Revoke “Data export”?";

		await user.keyboard("{Escape}");
		const result = screen.getByRole("alertdialog");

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
