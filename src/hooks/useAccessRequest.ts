import { useEffect, useMemo, useState } from "react";

import {
	type AppAddress,
	InvalidAppAddress,
} from "../lib/appAccess/appAddress";
import {
	FailedAccessCall,
	MissingAccessRequest,
} from "../lib/appAccess/errors";
import type {
	AccessRequest,
	AccessRequestAnswer,
	AppAccessGateway,
} from "../lib/appAccess/gateway";
import { useLoad } from "./useLoad";

/** What is known about an access request, or why it cannot get an answer. */
export type AccessRequestState =
	| { status: "open"; request: AccessRequest }
	| { status: "leaving"; to: AppAddress }
	| { status: "missing" }
	| { status: "unsafe" }
	| { status: "rejected" }
	| { status: "failed" };

/**
 * Reads the access request `id`. `state` is `null` during the read. `answer` sends the
 * answer of the user.
 *
 * After an answer, or if the user allowed the app before, `state` is `leaving`. The hook
 * then calls `leave` with the address of the app. While `canLeave` is `false`, this call
 * waits. `pending` is `true` while an answer runs. If the answer does not reach the auth
 * service, `hasFailed` is `true`, the request stays open, and the user can answer again.
 * `retry` reads the request again.
 * If the service refuses a call for a reason that a retry cannot fix, `state` is `rejected`.
 *
 * Pass the same `gateway` on every render, because a new one starts a new read.
 */
export function useAccessRequest(
	gateway: AppAccessGateway,
	id: string,
	leave: (to: AppAddress) => void,
	canLeave: boolean,
) {
	const [pending, setPending] = useState(false);
	const [hasFailed, setHasFailed] = useState(false);
	const load = useMemo(() => {
		// A read can use up the request, so two reads at once share one call. React
		// runs an effect twice in development.
		let running: Promise<AccessRequestState> | null = null;
		return () => {
			running ??= gateway
				.readRequest(id)
				.then(stateOfAnswer, stateOfFailure)
				.finally(() => {
					running = null;
				});
			return running;
		};
	}, [gateway, id]);
	const { state, retry, update } = useLoad(load);

	// biome-ignore lint/correctness/useExhaustiveDependencies: A new callback must not leave again
	useEffect(() => {
		if (canLeave && state?.status === "leaving") leave(state.to);
	}, [state, canLeave]);

	const answer = async (send: "allow" | "refuse") => {
		setPending(true);
		setHasFailed(false);
		const next = await gateway[send](id).then(leaving, stateOfFailure);
		if (next.status === "failed") setHasFailed(true);
		else update(() => next);
		setPending(false);
	};

	return { state, pending, hasFailed, retry, answer };
}

function stateOfAnswer(answer: AccessRequestAnswer): AccessRequestState {
	return answer.status === "open" ? answer : leaving(answer.returnTo);
}

function leaving(to: AppAddress): AccessRequestState {
	return { status: "leaving", to };
}

function stateOfFailure(error: unknown): AccessRequestState {
	if (error instanceof MissingAccessRequest) return { status: "missing" };
	if (error instanceof InvalidAppAddress) return { status: "unsafe" };
	if (error instanceof FailedAccessCall && !error.isUnreachable) {
		return { status: "rejected" };
	}
	return { status: "failed" };
}
