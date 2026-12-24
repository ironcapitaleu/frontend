import { type RefObject, useRef } from "react";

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
} from "@/components/ui/alert-dialog";
import { toast } from "@/components/ui/sonner";
import { useKeyAction } from "@/hooks/useKeyAction";
import type { ApiKey } from "@/lib/apiKeys/gateway";

/**
 * The dialog that asks before the revocation of one API key. It stays open while
 * the revocation runs and after a failure.
 *
 * Render it outside the row of the key. A failed request can still have revoked
 * the key, and then the row goes away while the dialog shows the failure.
 */
export function RevokeKeyDialog({
	apiKey,
	open,
	onOpenChange,
	onRevoke,
	focusAfterRevoke,
}: {
	apiKey: ApiKey;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Revokes the key. A rejection shows an error in the dialog. */
	onRevoke: (id: string) => Promise<void>;
	/** Gets the focus after a revocation, because the button of the key goes away. */
	focusAfterRevoke: RefObject<HTMLElement | null>;
}) {
	const { pending, error, run, clearError } = useKeyAction();
	const isRevoked = useRef(false);

	const changeOpen = (next: boolean) => {
		if (pending) return;
		clearError();
		// One dialog serves every key, and the same key again while the list is out
		// of date.
		isRevoked.current = false;
		onOpenChange(next);
	};

	const revoke = async () => {
		const hasWorked = await run(async () => {
			await onRevoke(apiKey.id);
			return true;
		});
		if (!hasWorked) return;
		isRevoked.current = true;
		onOpenChange(false);
		toast.success(`“${apiKey.name}” is revoked.`);
	};

	const returnFocus = () => {
		if (!isRevoked.current && apiKey.revokedAt === null) return true;
		// A returned element does not work here. Base UI moves the focus on to the
		// first button in it, which can be the button that goes away.
		focusAfterRevoke.current?.focus();
		return false;
	};

	return (
		<AlertDialog open={open} onOpenChange={changeOpen}>
			<AlertDialogContent finalFocus={returnFocus}>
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
						{pending ? "Revoking…" : "Revoke key"}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
