import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	DeleteAccountDialog,
	type DeleteAccountDialogProps,
} from "./DeleteAccountDialog";

/** The card that deletes the account, after a dialog that asks for a confirmation. */
export function DeleteAccount(
	props: Omit<DeleteAccountDialogProps, "open" | "onOpenChange">,
) {
	const [open, setOpen] = useState(false);

	return (
		<Card>
			<CardHeader>
				<CardTitle>
					<h2 className="font-serif text-xl font-normal">Delete account</h2>
				</CardTitle>
			</CardHeader>
			<CardContent className="flex flex-col items-start gap-4">
				<p className="text-left text-base">
					This deletes your saved items, revokes your API keys, and ends your
					plan. You cannot undo it.
				</p>
				<Button
					variant="destructive"
					className="btn-tactile pointer-coarse:min-h-11"
					aria-haspopup="dialog"
					onClick={() => setOpen(true)}
				>
					Delete account
				</Button>
			</CardContent>
			<DeleteAccountDialog {...props} open={open} onOpenChange={setOpen} />
		</Card>
	);
}
