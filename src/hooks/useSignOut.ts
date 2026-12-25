import { toast } from "../components/ui/sonner";
import { useAuthContext } from "../contexts/AuthContext";
import { useAuthAction } from "./useAuthAction";

// Two buttons can use the hook at once, and a sign-out with one of them also ends
// the message of the other one. So the hook does not hold it.
let failureToast: string | number | null = null;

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
		action: typeof signOut,
		success: string,
		failure: string,
	) => {
		if (pending) return;
		// The message of an old failure is wrong after a later success.
		if (failureToast !== null) toast.dismiss(failureToast);
		failureToast = null;
		if (await run(action)) {
			toast.success(success);
			return;
		}
		// The page can change with the failure, so the message stays longer than usual.
		failureToast = toast.error(failure, { duration: 10_000 });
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
