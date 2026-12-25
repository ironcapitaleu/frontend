import { toast } from "../components/ui/sonner";
import { useAuthContext } from "../contexts/AuthContext";
import { useAuthAction } from "./useAuthAction";

/**
 * Signs the current user out and reports the outcome in a toast. `signOut` does it on
 * this device, and `signOutEverywhere` on every device.
 *
 * Each component that calls this hook has its own `pending`. While it is `true`,
 * a further call of either one from that component does nothing.
 */
export function useSignOut() {
	const { signOut, signOutEverywhere } = useAuthContext();
	const { pending, run } = useAuthAction();

	const runAndReport = async (action: typeof signOut, success: string) => {
		if (pending) return;
		if (await run(action)) toast.success(success);
		else toast.error("The sign-out did not work. Try again.");
	};

	return {
		pending,
		signOut: () => runAndReport(signOut, "You are signed out."),
		signOutEverywhere: () =>
			runAndReport(
				signOutEverywhere,
				"You are signed out. Your other devices follow soon.",
			),
	};
}
