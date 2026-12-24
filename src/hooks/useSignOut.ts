import { toast } from "../components/ui/sonner";
import { useAuthContext } from "../contexts/AuthContext";
import { useAuthAction } from "./useAuthAction";

/**
 * Signs the current user out and reports the outcome in a toast.
 *
 * A call while a sign-out still runs does nothing. `pending` says whether one
 * runs.
 */
export function useSignOut() {
	const { signOut } = useAuthContext();
	const { pending, run } = useAuthAction();

	const signOutAndReport = async () => {
		if (pending) return;
		if (await run(signOut)) toast.success("You are signed out.");
		else toast.error("The sign-out did not work. Try again.");
	};

	return { pending, signOut: signOutAndReport };
}
