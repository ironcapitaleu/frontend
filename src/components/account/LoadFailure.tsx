import { useState } from "react";

import { PendingButton } from "@/components/ui/pending-button";

/** Says that a load failed, with "Try again" below the text. */
export function LoadFailure({
	text,
	onRetry,
}: {
	text: string;
	/** Starts a new load. A promise keeps the button off until it settles. */
	onRetry: () => void | Promise<void>;
}) {
	const [pending, setPending] = useState(false);

	const tryAgain = async () => {
		setPending(true);
		await onRetry();
		setPending(false);
	};

	return (
		<div role="alert" className="flex flex-col items-start gap-4">
			<p className="text-left text-base">{text}</p>
			<PendingButton variant="outline" disabled={pending} onClick={tryAgain}>
				{pending ? "Loading…" : "Try again"}
			</PendingButton>
		</div>
	);
}
