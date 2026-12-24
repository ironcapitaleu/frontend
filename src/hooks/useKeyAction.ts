import { useState } from "react";

import {
	ExceededKeyLimit,
	MissingApiAccess,
	toApiKeyFailure,
} from "../lib/apiKeys/errors";

/**
 * Runs one change of the API keys at a time and holds its pending flag and the
 * message of its failure. `run` resolves the result, or `null` when the change
 * failed. `clearError` removes the message, for example when a dialog closes.
 */
export function useKeyAction() {
	const [pending, setPending] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const run = async <T>(action: () => Promise<T>): Promise<T | null> => {
		setPending(true);
		setError(null);
		try {
			return await action();
		} catch (failure) {
			setError(messageOf(failure));
			return null;
		} finally {
			setPending(false);
		}
	};

	return { pending, error, run, clearError: () => setError(null) };
}

function messageOf(error: unknown): string {
	const failure = toApiKeyFailure(error);
	if (failure instanceof ExceededKeyLimit) {
		return "Your account can hold no more active keys. Revoke one to create another.";
	}
	if (failure instanceof MissingApiAccess) return "Your plan has no API calls.";
	return "The request did not work. Try again.";
}
