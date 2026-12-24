import { toast } from "../components/ui/sonner";
import { useAuthContext } from "../contexts/AuthContext";
import { useAuthAction } from "./useAuthAction";

/**
 * Signs the current user out and reports the outcome in a toast.
 *
 * Each component that calls this hook has its own `pending`. While it is `true`,
 * a further call from that component does nothing.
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
