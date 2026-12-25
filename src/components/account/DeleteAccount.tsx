import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { AccountGateway } from "@/lib/account/gateway";
import { DeleteAccountDialog } from "./DeleteAccountDialog";

/** The card that deletes the account, after a dialog that asks for a confirmation. */
export function DeleteAccount({
	email,
	gateway,
	onDeleted,
}: {
	/** The email that the user types to confirm, or `null` for an account without one. */
	email: string | null;
	gateway: AccountGateway;
	/** Called once the account is gone. Drop the session of this device here. */
	onDeleted: () => void;
}) {
	const [open, setOpen] = useState(false);

	const remove = async () => {
		await gateway.deleteAccount();
		setOpen(false);
		onDeleted();
	};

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
					onClick={() => setOpen(true)}
				>
					Delete account
				</Button>
			</CardContent>
			<DeleteAccountDialog
				email={email}
				open={open}
				onOpenChange={setOpen}
				onDelete={remove}
			/>
		</Card>
	);
}
