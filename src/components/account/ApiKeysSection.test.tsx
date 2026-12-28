import userEvent, { type UserEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Toaster } from "@/components/ui/sonner";
import {
	FailedApiKeyRequest,
	MissingApiAccess,
} from "../../lib/apiKeys/errors";
import type { ApiKeyGateway } from "../../lib/apiKeys/gateway";
import { alwaysFailingApiKeys } from "../../test/fixtures/apiKeys/always-failing";
import { inMemoryApiKeys } from "../../test/fixtures/apiKeys/in-memory";
import {
	fakeActiveKey,
	fakeRevokedKey,
} from "../../test/fixtures/apiKeys/keys";
import { render, screen, waitFor } from "../../test/render";
import { ApiKeysSection } from "./ApiKeysSection";

async function submitNewKey(user: UserEvent, name: string) {
	await user.click(await screen.findByRole("button", { name: "Create key" }));
	await user.click(screen.getByRole("textbox", { name: "Name" }));
	await user.paste(name);
	await user.click(screen.getByRole("button", { name: "Create key" }));
}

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

	it("should say that the account is full when the active keys reach the limit", async () => {
		const expectedResult =
			"You have 1 active key, the most an account can hold. Revoke one to create another.";

		render(<ApiKeysSection gateway={inMemoryApiKeys([fakeActiveKey], 1)} />);
		const result = await screen.findByText(/the most an account can hold/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should not say to create the new key first when the account is full", async () => {
		render(<ApiKeysSection gateway={inMemoryApiKeys([fakeActiveKey], 1)} />);

		const expectedResult = null;

		await screen.findByRole("table", { name: "Active API keys" });
		const result = screen.queryByText(/To replace a key/);

		expect(result).toBe(expectedResult);
	});

	it("should not say that the account is full when only a revoked key fills the limit", async () => {
		render(
			<ApiKeysSection
				gateway={inMemoryApiKeys([fakeActiveKey, fakeRevokedKey], 2)}
			/>,
		);

		const expectedResult = null;

		await screen.findByRole("table", { name: "Active API keys" });
		const result = screen.queryByText(/the most an account can hold/);

		expect(result).toBe(expectedResult);
	});

	it("should show the missing access and no retry when the plan has no API calls", async () => {
		const expectedResult = "Your plan has no API calls.";

		render(
			<ApiKeysSection gateway={alwaysFailingApiKeys(new MissingApiAccess())} />,
		);
		const result = await screen.findByText(/Your plan/);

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

	it("should say that the list can be out of date when the load after a revocation fails", async () => {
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

		const expectedResult = "This list can be out of date";

		await user.click(screen.getByRole("button", { name: "Revoke key" }));
		const result = await screen.findByText(/^This list/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should confirm the revocation when the new list does not arrive", async () => {
		const working = inMemoryApiKeys([
			{ ...fakeActiveKey, name: "Nightly job" },
		]);
		let loads = 0;
		const gateway: ApiKeyGateway = {
			...working,
			listKeys: () => {
				loads += 1;
				return loads > 1 ? new Promise(() => {}) : working.listKeys();
			},
		};
		render(
			<>
				<ApiKeysSection gateway={gateway} />
				<Toaster />
			</>,
		);
		const user = userEvent.setup();
		await user.click(
			await screen.findByRole("button", { name: "Revoke Nightly job" }),
		);

		const expectedResult = "“Nightly job” is revoked.";

		await user.click(screen.getByRole("button", { name: "Revoke key" }));
		// Sonner also shows the toasts of earlier tests, so the name is unique.
		const result = await screen.findByText(/“Nightly job” is/);

		expect(result).toHaveTextContent(expectedResult);
	});

	it("should disable the button when the user tries again", async () => {
		const working = inMemoryApiKeys([fakeActiveKey]);
		let loads = 0;
		const gateway: ApiKeyGateway = {
			...working,
			listKeys: async () => {
				loads += 1;
				if (loads === 1) return working.listKeys();
				if (loads === 2) throw new FailedApiKeyRequest();
				return new Promise(() => {});
			},
		};
		render(<ApiKeysSection gateway={gateway} />);
		const user = userEvent.setup();
		await user.click(
			await screen.findByRole("button", { name: "Revoke Data export" }),
		);
		await user.click(screen.getByRole("button", { name: "Revoke key" }));

		const expectedResult = "true";

		await user.click(await screen.findByRole("button", { name: "Try again" }));
		const button = await screen.findByRole("button", { name: "Loading…" });
		const result = button.getAttribute("aria-disabled");

		expect(result).toBe(expectedResult);
	});

	it("should keep the message of the failure when the failed request did revoke the key", async () => {
		const working = inMemoryApiKeys([fakeActiveKey]);
		const gateway: ApiKeyGateway = {
			...working,
			revokeKey: async (id) => {
				await working.revokeKey(id);
				throw new FailedApiKeyRequest();
			},
		};
		render(<ApiKeysSection gateway={gateway} />);
		const user = userEvent.setup();
		await user.click(
			await screen.findByRole("button", { name: "Revoke Data export" }),
		);

		const expectedResult = "The request did not work. Try again.";

		await user.click(screen.getByRole("button", { name: "Revoke key" }));
		await screen.findByText("Show 1 revoked key");
		const result = screen.getByRole("alert");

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

	it("should put the focus on the section when the user tries again after a failed load", async () => {
		render(<ApiKeysSection gateway={alwaysFailingApiKeys()} />);

		const expectedResult = "API keys";

		await userEvent
			.setup()
			.click(await screen.findByRole("button", { name: "Try again" }));
		const result = document.activeElement;

		expect(result).toHaveAccessibleName(expectedResult);
	});

	it("should send no request when an active key has the name of the new key", async () => {
		const working = inMemoryApiKeys([fakeActiveKey]);
		const createKey = vi.fn(working.createKey);
		render(<ApiKeysSection gateway={{ ...working, createKey }} />);

		const expectedResult = 0;

		await submitNewKey(userEvent.setup(), fakeActiveKey.name);
		const result = createKey.mock.calls.length;

		expect(result).toBe(expectedResult);
	});

	it("should create the key when only a revoked key has the name", async () => {
		render(<ApiKeysSection gateway={inMemoryApiKeys([fakeRevokedKey])} />);

		const expectedResult = "Your new key: First test";

		await submitNewKey(userEvent.setup(), fakeRevokedKey.name);
		const result = await screen.findByRole("heading", { name: /^Your new/ });

		expect(result).toHaveTextContent(expectedResult);
	});

	it.each([
		["fails", () => Promise.reject(new FailedApiKeyRequest())],
		["does not answer", () => new Promise<never>(() => {})],
	])(
		"should create a key with the name of a revoked key when the load after the revocation %s",
		async (_, reload) => {
			const working = inMemoryApiKeys([fakeActiveKey]);
			let loads = 0;
			const gateway: ApiKeyGateway = {
				...working,
				listKeys: () => {
					loads += 1;
					return loads > 1 ? reload() : working.listKeys();
				},
			};
			render(<ApiKeysSection gateway={gateway} />);
			const user = userEvent.setup();
			await user.click(
				await screen.findByRole("button", { name: "Revoke Data export" }),
			);
			await user.click(screen.getByRole("button", { name: "Revoke key" }));
			await waitFor(() => {
				if (screen.queryByRole("alertdialog")) throw new Error("still open");
			});

			const expectedResult = "Your new key: Data export";

			await submitNewKey(user, fakeActiveKey.name);
			const result = await screen.findByRole("heading", { name: /^Your new/ });

			expect(result).toHaveTextContent(expectedResult);
		},
	);

	it.each([
		["works", (working: ApiKeyGateway) => working.listKeys()],
		["fails", () => Promise.reject(new FailedApiKeyRequest())],
	])(
		"should create a key with the name of a key when another tab revoked that key and the next load %s",
		async (_, reload) => {
			const working = inMemoryApiKeys([fakeActiveKey]);
			let loads = 0;
			const gateway: ApiKeyGateway = {
				...working,
				listKeys: () => {
					loads += 1;
					return loads > 1 ? reload(working) : working.listKeys();
				},
			};
			render(<ApiKeysSection gateway={gateway} />);
			await screen.findByRole("table", { name: "Active API keys" });
			await working.revokeKey(fakeActiveKey.id);

			const expectedResult = "Your new key: Data export";

			await submitNewKey(userEvent.setup(), fakeActiveKey.name);
			const result = await screen.findByRole("heading", { name: /^Your new/ });

			expect(result).toHaveTextContent(expectedResult);
		},
	);
});
