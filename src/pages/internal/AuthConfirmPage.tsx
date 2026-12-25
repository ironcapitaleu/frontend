import { useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";

import { AuthErrorAlert } from "@/components/auth/AuthErrorAlert";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { Heading } from "@/components/ui/heading";
import { PendingButton } from "@/components/ui/pending-button";
import { Text, TextLink } from "@/components/ui/text";
import { useAuthContext } from "../../contexts/AuthContext";
import { usePageTravel } from "../../contexts/PageTravelContext";
import { useAuthAction } from "../../hooks/useAuthAction";
import { useSignInReturn } from "../../hooks/useSignInReturn";

/**
 * The page that the link in the sign-in mail opens, at
 * `/auth/confirm?token_hash=…`.
 *
 * Why a button? A mail scanner opens every link in a mail. The page checks the
 * token hash only after the visitor clicks, so a scanner uses up nothing. After
 * the sign-in, the page goes to `/login`, which leads back to the page where the
 * sign-in started.
 */
export default function AuthConfirmPage() {
	const [searchParams] = useSearchParams();
	const tokenHash = searchParams.get("token_hash");
	const { verifySignInLink } = useAuthContext();
	const { pending, error, run } = useAuthAction();
	const { returnPath, saving } = useSignInReturn();
	const { isTraveling } = usePageTravel();
	const [isSignedIn, setIsSignedIn] = useState(false);

	const confirm = async () => {
		if (tokenHash && (await run(() => verifySignInLink(tokenHash)))) {
			setIsSignedIn(true);
		}
	};

	// A page that the visitor left stays mounted during the travel to the home
	// page. A redirect from it pulls the visitor off the home page.
	if (isSignedIn && !isTraveling) {
		// The tab where the sign-in started signs in at the same moment and removes
		// the stored values, so this tab carries what it read when it opened.
		return <Navigate to="/login" replace state={{ returnPath, saving }} />;
	}

	return (
		<AuthPanel>
			<Heading level={1} variant="section" className="text-center">
				Sign in on this device
			</Heading>
			<Text font="sans" size="lg" className="text-center">
				{tokenHash
					? "Click the button to finish the sign-in."
					: "This link has no sign-in token."}{" "}
				To get a new mail, go to the{" "}
				<TextLink render={<Link to="/login" />}>sign-in page</TextLink>.
			</Text>
			<AuthErrorAlert message={error} />
			<PendingButton
				className="w-full py-5"
				disabled={!tokenHash || pending}
				// Without a token, Tab skips the button.
				focusableWhenDisabled={pending}
				onClick={confirm}
			>
				Sign in
			</PendingButton>
		</AuthPanel>
	);
}
