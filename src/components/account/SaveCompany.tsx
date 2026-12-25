import { useEffect } from "react";
import { Link, useLocation } from "react-router";

import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { useAuthContext } from "@/contexts/AuthContext";
import { signInState } from "@/lib/auth/returnPath";
import { localStorageOrNull } from "@/lib/recentStorage";
import { storePendingSave } from "@/lib/savedItems/pendingSave";
import { cn } from "@/lib/utils";
import { SaveButton } from "./SaveButton";
import {
	SaveCompanyButton,
	type SaveCompanyButtonProps,
} from "./SaveCompanyButton";

/**
 * Saves a company for any visitor. A signed-in user gets the
 * {@link SaveCompanyButton}. For a signed-out visitor, the button opens a dialog
 * that leads to the sign-in and back to this page, which then saves the company.
 */
export function SaveCompany(props: SaveCompanyButtonProps) {
	const { user, loading } = useAuthContext();

	if (user) return <SaveCompanyButton {...props} />;
	if (loading) return <SaveButton name={props.company.name} disabled />;
	return <SignInToSave company={props.company} />;
}

function SignInToSave({ company }: Pick<SaveCompanyButtonProps, "company">) {
	const location = useLocation();

	// A visitor who is back without a sign-in gave up the save. Otherwise, the
	// next person on this browser gets the company.
	useEffect(() => storePendingSave(localStorageOrNull(), null, Date.now()), []);

	return (
		<AlertDialog>
			<AlertDialogTrigger render={<SaveButton name={company.name} />} />
			<AlertDialogContent>
				<AlertDialogHeader className="place-items-start text-left">
					<AlertDialogTitle className="font-serif text-xl font-normal">
						Save this company
					</AlertDialogTitle>
					<AlertDialogDescription className="text-left wrap-anywhere">
						To save {company.name}, sign in first. An account is free, and you
						come back to this page.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel className="btn-tactile pointer-coarse:min-h-11">
						Not now
					</AlertDialogCancel>
					<Link
						to="/login"
						state={{ ...signInState(location), saving: company.name }}
						className={cn(
							buttonVariants(),
							"btn-tactile pointer-coarse:min-h-11",
						)}
						onClick={() =>
							storePendingSave(localStorageOrNull(), company, Date.now())
						}
					>
						Sign in or create an account
					</Link>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
