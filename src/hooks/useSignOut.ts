import { useRef } from "react";

import { toast } from "../components/ui/sonner";
import { useAuthContext } from "../contexts/AuthContext";
import { useAuthAction } from "./useAuthAction";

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
	const failureToast = useRef<string | number | null>(null);

	const runAndReport = async (
		action: typeof signOut,
		success: string,
		failure: string,
	) => {
		if (pending) return;
		// The message of an old failure is wrong after a later success.
		if (failureToast.current !== null) toast.dismiss(failureToast.current);
		failureToast.current = null;
		if (await run(action)) {
			toast.success(success);
			return;
		}
		// The page can change with the failure, so the message stays longer than usual.
		failureToast.current = toast.error(failure, { duration: 10_000 });
	};

	return {
		pending,
		signOut: () =>
			runAndReport(
				signOut,
				"You are signed out.",
				"The sign-out did not work. Try again.",
			),
		signOutEverywhere: () =>
			runAndReport(
				signOutEverywhere,
				"You are signed out. Your other devices follow soon.",
				"Your other devices can still be signed in. Try again. If you are signed out here, sign in first.",
			),
	};
}
