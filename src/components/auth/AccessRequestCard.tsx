import { Heading } from "@/components/ui/heading";
import { PendingButton } from "@/components/ui/pending-button";
import type { AccessRequest } from "@/lib/appAccess/gateway";
import { AuthErrorAlert } from "./AuthErrorAlert";

/**
 * Asks the user to allow or refuse the access of an app. The host stands out more than
 * the name, because any app can give itself any name. The name and the host are plain
 * text, never a link.
 */
export function AccessRequestCard({
	request: { appName, returnAddress },
	email,
	pending,
	error,
	onAnswer,
}: {
	request: AccessRequest;
	/** The email of the signed-in user, or `null` if the account has none. */
	email: string | null;
	/** An answer runs, so both buttons are off. */
	pending: boolean;
	/** The message of an answer that failed, or `null`. */
	error: string | null;
	onAnswer: (answer: "allow" | "refuse") => void;
}) {
	// Both buttons look the same, so the page does not push the user to one answer.
	const button = {
		variant: "secondary",
		className: "flex-1 py-5",
		disabled: pending,
	} as const;

	return (
		<>
			<Heading level={1} variant="section" className="text-center">
				Allow access to your account?
			</Heading>
			<dl className="border-y border-border py-4 text-left">
				<dt className="text-sm text-muted-foreground">
					Name that the app gave itself
				</dt>
				{/* A long name must not push the host off the screen. */}
				<dd className="mb-4 line-clamp-2 text-base wrap-anywhere">
					<bdi>{appName ?? "No name"}</bdi>
				</dd>
				<dt className="text-sm text-muted-foreground">
					Address that gets the access
				</dt>
				<dd className="font-monospace text-xl font-semibold break-all">
					{returnAddress.host}
				</dd>
			</dl>
			<p className="text-left text-lg">
				{returnAddress.isLocal
					? "This address belongs to a program on your computer. Allow access only if you started this sign-in there yourself."
					: "Any app can use any name. Allow access only if you know and trust this address."}
			</p>
			<div className="flex flex-col gap-2">
				<p className="text-left text-base">If you allow it, the app can:</p>
				<ul className="list-disc pl-5 text-left text-base">
					<li>Read Arkadic figures</li>
					<li>Use the API calls of your account</li>
					<li>
						See the ID, the email address, the name, and the picture of your
						account
					</li>
				</ul>
				<p className="text-left text-base wrap-anywhere">
					The app signs in as you{email && `, ${email}`}. It gets no access to
					your mailbox or to your Google or GitHub account.
				</p>
			</div>
			<AuthErrorAlert message={error} />
			<div className="flex gap-3">
				<PendingButton {...button} onClick={() => onAnswer("refuse")}>
					Refuse
				</PendingButton>
				<PendingButton {...button} onClick={() => onAnswer("allow")}>
					Allow
				</PendingButton>
			</div>
		</>
	);
}
