import { useAuthContext } from "@/contexts/AuthContext";
import { SaveScreenButton } from "./SaveScreenButton";
import {
	SaveScreenDialog,
	type SaveScreenDialogProps,
} from "./SaveScreenDialog";
import { SignInToSave } from "./SignInToSave";

/**
 * Saves a screen for any visitor. A signed-in user gets the
 * {@link SaveScreenDialog}. For a signed-out visitor, the button opens a dialog
 * that leads to the sign-in and back to this page, which then gets the settings
 * back and asks for a name. If the site has no accounts, it shows nothing.
 */
export function SaveScreen(props: SaveScreenDialogProps) {
	const { user, loading, hasAccounts } = useAuthContext();

	if (!hasAccounts) return null;
	if (user) return <SaveScreenDialog {...props} />;
	if (loading) return <SaveScreenButton disabled />;
	return (
		<SignInToSave
			button={<SaveScreenButton />}
			title="Save this screen"
			saving={{ screen: props.settings }}
		>
			Sign in to save these filters and columns. An account is free, and your
			filters stay as they are.
		</SignInToSave>
	);
}
