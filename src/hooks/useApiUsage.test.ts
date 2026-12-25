import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ApiUsage, UsageGateway } from "../lib/usage/gateway";
import { alwaysFailingUsage } from "../test/fixtures/usage/always-failing";
import { alwaysLoadedUsage } from "../test/fixtures/usage/always-loaded";
import { fakeUsage } from "../test/fixtures/usage/usage";
import { useApiUsage } from "./useApiUsage";

const LOADING = { status: "loading" };
const FAILED = { status: "failed" };
const READY = { status: "ready", usage: fakeUsage };

/** A call that throws instead of rejecting. */
const throwing = (): never => {
	throw new TypeError("Cannot read the answer");
};

/** Runs the hook and waits for the answers that are there at once. */
async function renderSettled(gateway: UsageGateway) {
	const hook = renderHook((held: UsageGateway) => useApiUsage(held), {
		initialProps: gateway,
	});
	await act(async () => {});
	return hook;
}

/** A gateway whose calls answer when the test says so. */
function answeringLater() {
	const answers: ((usage: ApiUsage) => void)[] = [];
	const gateway: UsageGateway = {
		readUsage: () => new Promise((resolve) => answers.push(resolve)),
	};
	return { gateway, answers };
}

describe("useApiUsage", () => {
	it.each([
		[
			"be loading",
			"the backend did not answer yet",
			answeringLater().gateway,
			LOADING,
		],
		["hold the usage", "the load succeeds", alwaysLoadedUsage(), READY],
		["be failed", "the load fails", alwaysFailingUsage(), FAILED],
		[
			"be failed",
			"the gateway throws instead of rejecting",
			{ readUsage: throwing },
			FAILED,
		],
	])("should %s when %s", async (_, __, gateway, state) => {
		const expectedResult = state;

		const { result: hook } = await renderSettled(gateway);
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should hold the usage when a retry succeeds after a failure", async () => {
		let source = alwaysFailingUsage();
		const { result: hook } = await renderSettled({
			readUsage: () => source.readUsage(),
		});
		source = alwaysLoadedUsage();

		const expectedResult = READY;

		await act(async () => hook.current.retry());
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should be loading when a retry runs", async () => {
		let source = alwaysFailingUsage();
		const { result: hook } = await renderSettled({
			readUsage: () => source.readUsage(),
		});
		source = answeringLater().gateway;

		const expectedResult = LOADING;

		await act(async () => hook.current.retry());
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should drop the usage when the gateway changes", async () => {
		const { result: hook, rerender } = await renderSettled(alwaysLoadedUsage());

		const expectedResult = LOADING;

		rerender(answeringLater().gateway);
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});

	it("should keep the usage of the new gateway when the old one answers last", async () => {
		const old = answeringLater();
		const { result: hook, rerender } = await renderSettled(old.gateway);

		const expectedResult = READY;

		rerender(alwaysLoadedUsage());
		await act(async () => {});
		await act(async () => old.answers[0]({ ...fakeUsage, days: [] }));
		const result = hook.current.state;

		expect(result).toEqual(expectedResult);
	});
});
