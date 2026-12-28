import { useState } from "react";

import {
	type ApiKeyFailure,
	DuplicateKeyName,
	ExceededKeyLimit,
	MissingApiAccess,
	toApiKeyFailure,
} from "../lib/apiKeys/errors";

/** The message when another active key has the name of the new key. */
export const NAME_TAKEN_TEXT =
	"You already have an active key with this name. Choose another name.";

/**
 * Runs a change of the API keys and holds its pending flag and the message of
 * its failure. `isNameTaken` says that the change failed because another active
 * key has the name. `run` resolves the result, or `null` when the change
 * failed. `clearError` removes the message, for example when a dialog closes.
 */
export function useKeyAction(
	/** The message when the result of the request is unknown. */
	requestFailure = "The request did not work. Try again.",
) {
	const [pending, setPending] = useState(false);
	const [failure, setFailure] = useState<ApiKeyFailure | null>(null);

	const run = async <T>(action: () => Promise<T>): Promise<T | null> => {
		setPending(true);
		setFailure(null);
		try {
			return await action();
		} catch (error) {
			setFailure(toApiKeyFailure(error));
			return null;
		} finally {
			setPending(false);
		}
	};

	return {
		pending,
		error: failure && messageOf(failure, requestFailure),
		isNameTaken: failure instanceof DuplicateKeyName,
		run,
		clearError: () => setFailure(null),
	};
}

function messageOf(failure: ApiKeyFailure, requestFailure: string): string {
	if (failure instanceof DuplicateKeyName) return NAME_TAKEN_TEXT;
	if (failure instanceof ExceededKeyLimit) {
		return "Your account can hold no more active keys. Revoke one to create another.";
	}
	if (failure instanceof MissingApiAccess) return "Your plan has no API calls.";
	return requestFailure;
}
