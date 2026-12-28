import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { FailedAccountDeletion } from "@/lib/account/errors";

/**
 * The message after a deletion of the account that did not work. For a
 * {@link FailedAccountDeletion}, it says that nothing changed. For any other error, it
 * says that the result is unknown.
 */
export function DeletionFailure({ error }: { error: unknown }) {
	const isUnchanged = error instanceof FailedAccountDeletion;

	return (
		<Alert variant="destructive">
			<AlertTitle>
				{isUnchanged
					? "Your account was not deleted."
					: "We do not know if the deletion worked."}
			</AlertTitle>
			<AlertDescription>
				{isUnchanged && "Nothing changed. "}Try again later.
			</AlertDescription>
		</Alert>
	);
}
