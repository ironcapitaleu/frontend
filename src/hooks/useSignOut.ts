import { loadToast } from "../components/ui/sonner/loadToast";
import { useAuthContext } from "../contexts/AuthContext";
import { useAuthAction } from "./useAuthAction";

/** The devices that a sign-out covers. */
type Scope = "here" | "everywhere";

// Two components can call the hook at once, and a sign-out from one of them can make
// the failure message of the other one wrong. So all callers share the IDs.
const failureToasts: Record<Scope, string | number | null> = {
	here: null,
	everywhere: null,
};

const closeFailure = async (scope: Scope) => {
	const id = failureToasts[scope];
	failureToasts[scope] = null;
	if (id !== null) (await loadToast())?.dismiss(id);
};

/**
 * Signs the current user out and reports the outcome in a toast. `signOut`
 * ends the session of this device. `signOutEverywhere` ends the session of every device.
 *
 * Each component that calls this hook has its own `pending`. While it is `true`,
 * a further call of either one from that component does nothing.
 */
export function useSignOut() {
	const { signOut, signOutEverywhere } = useAuthContext();
	const { pending, run } = useAuthAction();

	const runAndReport = async (
		scope: Scope,
		action: typeof signOut,
		success: string,
		failure: string,
	) => {
		if (pending) return;
		void closeFailure("here");
		// A sign-out on this device alone leaves the other devices signed in, so their
		// warning stays.
		if (scope === "everywhere") void closeFailure("everywhere");
		const isDone = await run(action);
		const toast = await loadToast();
		if (isDone) {
			toast?.success(success);
			return;
		}
		// The page can change with the failure, so the message stays longer than usual.
		failureToasts[scope] = toast?.error(failure, { duration: 10_000 }) ?? null;
	};

	return {
		pending,
		signOut: () =>
			runAndReport(
				"here",
				signOut,
				"You are signed out.",
				"The sign-out did not work. Try again.",
			),
		signOutEverywhere: () =>
			runAndReport(
				"everywhere",
				signOutEverywhere,
				"You are signed out. Your other devices follow soon.",
				"Your other devices can still be signed in. Try again. If you are signed out here, sign in first.",
			),
	};
}
