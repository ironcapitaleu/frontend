import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { describe, expect, it } from "vitest";

import type { ApiKey } from "../../lib/apiKeys/gateway";
import { fakeActiveKey } from "../../test/fixtures/apiKeys/keys";
import { render, screen, waitFor } from "../../test/render";
import { RevokeKeyDialog } from "./RevokeKeyDialog";

describe("RevokeKeyDialog", () => {
	it("should focus the given element when the key is revoked while the dialog is open", async () => {
		const target = createRef<HTMLElement>();
		const dialog = (apiKey: ApiKey, open: boolean) => (
			<section ref={target} tabIndex={-1} aria-label="API keys">
				<button type="button">Revoke</button>
				<RevokeKeyDialog
					apiKey={apiKey}
					open={open}
					onOpenChange={changeOpen}
					onRevoke={async () => {}}
					focusAfterRevoke={target}
				/>
			</section>
		);
		const revokedKey = { ...fakeActiveKey, revokedAt: new Date("2026-12-24") };
		const changeOpen = () => rerender(dialog(revokedKey, false));
		const { rerender } = render(dialog(fakeActiveKey, false));
		const user = userEvent.setup();
		await user.click(screen.getByRole("button", { name: "Revoke" }));
		rerender(dialog(fakeActiveKey, true));
		rerender(dialog(revokedKey, true));

		const expectedResult = "API keys";

		await user.click(await screen.findByRole("button", { name: "Cancel" }));
		await waitFor(() => {
			if (screen.queryByRole("alertdialog")) throw new Error("still open");
		});
		const result = document.activeElement;

		expect(result).toHaveAccessibleName(expectedResult);
	});
});
