import { Button } from "@/components/ui/button";
import { useAuthContext } from "@/contexts/AuthContext";
import {
	SaveScreenDialog,
	type SaveScreenDialogProps,
} from "./SaveScreenDialog";
import { SignInToSave } from "./SignInToSave";

/**
 * Saves a screen for any visitor. A signed-in user gets the
 * {@link SaveScreenDialog}. For a signed-out visitor, the button opens a dialog
 * that leads to the sign-in and back to this page, which then gets the settings
 * back and asks for a name.
 */
export function SaveScreen(props: SaveScreenDialogProps) {
	const { user, loading } = useAuthContext();

	if (user) return <SaveScreenDialog {...props} />;
	const button = (
		<Button
			variant="outline"
			size="lg"
			className="btn-tactile pointer-coarse:min-h-11"
			disabled={loading}
		>
			Save screen
		</Button>
	);
	if (loading) return button;
	return (
		<SignInToSave
			button={button}
			title="Save this screen"
			saving={{ screen: props.settings }}
		>
			Sign in to save these filters and columns. An account is free, and your
			filters stay as they are.
		</SignInToSave>
	);
}
