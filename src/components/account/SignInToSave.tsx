import type { ReactElement, ReactNode } from "react";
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
import { signInState } from "@/lib/auth/returnPath";
import type { PendingSave } from "@/lib/savedItems/pendingSave";
import { cn } from "@/lib/utils";

/**
 * A button for a signed-out visitor, and the dialog that it opens. The dialog
 * leads to the sign-in and back to this page. The sign-in takes `saving` along.
 */
export function SignInToSave({
	button,
	title,
	children,
	saving,
}: {
	/** The button that opens the dialog. */
	button: ReactElement;
	title: string;
	/** Why the save needs a sign-in. */
	children: ReactNode;
	saving: PendingSave;
}) {
	const location = useLocation();

	return (
		<AlertDialog>
			<AlertDialogTrigger render={button} />
			<AlertDialogContent>
				<AlertDialogHeader className="place-items-start text-left">
					<AlertDialogTitle className="font-serif text-xl font-normal">
						{title}
					</AlertDialogTitle>
					<AlertDialogDescription className="text-left wrap-anywhere">
						{children}
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel className="btn-tactile pointer-coarse:min-h-11">
						Not now
					</AlertDialogCancel>
					<Link
						to="/login"
						state={{ ...signInState(location), saving }}
						className={cn(
							buttonVariants(),
							"btn-tactile pointer-coarse:min-h-11",
						)}
					>
						Sign in or create an account
					</Link>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
