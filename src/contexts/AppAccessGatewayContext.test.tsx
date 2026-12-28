import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { alwaysOpenAppAccess } from "../test/fixtures/appAccess/always-open";
import {
	AppAccessGatewayProvider,
	useAppAccessGateway,
} from "./AppAccessGatewayContext";

describe("useAppAccessGateway", () => {
	it("should throw a guidance error when used outside an AppAccessGatewayProvider", () => {
		const expectedResult =
			"useAppAccessGateway must be used within an AppAccessGatewayProvider";

		const result = () => renderHook(() => useAppAccessGateway());

		expect(result).toThrow(expectedResult);
	});

	it("should give a consumer the injected gateway when the consumer is inside the provider", () => {
		const gateway = alwaysOpenAppAccess();
		const wrapper = ({ children }: { children: ReactNode }) => (
			<AppAccessGatewayProvider gateway={gateway}>
				{children}
			</AppAccessGatewayProvider>
		);

		const expectedResult = gateway;

		const result = renderHook(() => useAppAccessGateway(), { wrapper }).result
			.current;

		expect(result).toBe(expectedResult);
	});
});
