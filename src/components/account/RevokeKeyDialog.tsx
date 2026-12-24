import { useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import type { ApiKey } from "@/lib/apiKeys/gateway";
import { useKeyAction } from "./useKeyAction";

/**
 * The button "Revoke" of one API key, and the dialog that asks before the
 * revocation. The dialog stays open while the revocation runs and after a
 * failure.
 */
export function RevokeKeyDialog({
	apiKey,
	onRevoke,
}: {
	apiKey: ApiKey;
	/** Revokes the key. A rejection shows an error in the dialog. */
	onRevoke: (id: string) => Promise<void>;
}) {
	const [open, setOpen] = useState(false);
	const { pending, error, run, showError } = useKeyAction();

	const changeOpen = (next: boolean) => {
		if (pending) return;
		showError(null);
		setOpen(next);
	};

	const revoke = async () => {
		const isRevoked = await run(async () => {
			await onRevoke(apiKey.id);
			return true;
		});
		if (!isRevoked) return;
		setOpen(false);
		toast.success(`“${apiKey.name}” is revoked.`);
	};

	return (
		<AlertDialog open={open} onOpenChange={changeOpen}>
			<AlertDialogTrigger
				render={
					<Button
						variant="outline"
						className="btn-tactile pointer-coarse:min-h-11"
						aria-label={`Revoke ${apiKey.name}`}
					/>
				}
			>
				Revoke
			</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogHeader className="place-items-start text-left">
					<AlertDialogTitle className="font-serif text-xl font-normal wrap-anywhere">
						Revoke “{apiKey.name}”?
					</AlertDialogTitle>
					<AlertDialogDescription className="text-left">
						Code that uses{" "}
						<span className="font-monospace">{apiKey.prefix}…</span> stops
						working within 60 seconds. You cannot undo this.
					</AlertDialogDescription>
				</AlertDialogHeader>
				{error && (
					<Alert variant="destructive">
						<AlertDescription>{error}</AlertDescription>
					</Alert>
				)}
				<AlertDialogFooter>
					<AlertDialogCancel
						className="btn-tactile pointer-coarse:min-h-11"
						disabled={pending}
					>
						Cancel
					</AlertDialogCancel>
					<AlertDialogAction
						variant="destructive"
						className="btn-tactile pointer-coarse:min-h-11"
						disabled={pending}
						onClick={revoke}
					>
						Revoke key
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
