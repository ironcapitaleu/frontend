import { useAuthContext } from "@/contexts/AuthContext";
import { SaveButton } from "./SaveButton";
import {
	SaveCompanyButton,
	type SaveCompanyButtonProps,
} from "./SaveCompanyButton";
import { SignInToSave } from "./SignInToSave";

/**
 * Saves a company for any visitor. A signed-in user gets the
 * {@link SaveCompanyButton}. For a signed-out visitor, the button opens a dialog
 * that leads to the sign-in and back to this page, which then saves the company.
 * If the site has no accounts, it shows nothing.
 */
export function SaveCompany(props: SaveCompanyButtonProps) {
	const { user, loading, hasAccounts } = useAuthContext();

	if (!hasAccounts) return null;
	if (user) return <SaveCompanyButton {...props} />;
	if (loading) return <SaveButton name={props.company.name} disabled />;
	return (
		<SignInToSave
			button={<SaveButton name={props.company.name} />}
			title="Save this company"
			saving={props.company}
		>
			To save {props.company.name}, sign in first. An account is free, and you
			come back to this page.
		</SignInToSave>
	);
}
