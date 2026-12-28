import { Navigate, useLocation, useSearchParams } from "react-router";

import { LoadFailure } from "@/components/account/LoadFailure";
import { LoadingRows } from "@/components/account/LoadingRows";
import { AccessRequestCard } from "@/components/auth/AccessRequestCard";
import { AuthPanel } from "@/components/auth/AuthPanel";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { useAppAccessGateway } from "../../contexts/AppAccessGatewayContext";
import { useAuthContext } from "../../contexts/AuthContext";
import { usePageTravel } from "../../contexts/PageTravelContext";
import { useAccessRequest } from "../../hooks/useAccessRequest";
import type { AppAddress } from "../../lib/appAccess/appAddress";
import { parseRequestId } from "../../lib/appAccess/gateway";
import { signInState } from "../../lib/auth/returnPath";

/** Replaces the page, so "Back" does not lead to a request that has its answer. */
const openApp = (to: AppAddress) => window.location.replace(to.value);

/** The states without a question, where only the app can start again. */
const NOTICES = {
	missing: {
		title: "This request is not open",
		text: "It expired, it already has an answer, or its link is incomplete. Go back to the app and connect to Arkadic again.",
	},
	unsafe: {
		title: "We cannot open this app",
		text: "The app gave an address that this site does not open. So we did not send the access to the app.",
	},
	rejected: {
		title: "We cannot take this request now",
		text: "This is not a problem with your connection. Go back to the app and connect to Arkadic again later.",
	},
};

/**
 * The page where the user allows or refuses the access of another app, such as Claude,
 * at `/oauth/consent?authorization_id=…`. Supabase Auth sends the user here.
 *
 * A signed-out visitor goes to the sign-in page and returns to the same request. If the
 * user allowed the app before, the page leads back to the app without a question.
 */
export default function OAuthConsentPage({
	leave = openApp,
}: {
	/** Opens the address of the app. A test passes a fake, because the real one leaves the site. */
	leave?: (to: AppAddress) => void;
}) {
	const [searchParams] = useSearchParams();
	const id = parseRequestId(searchParams.get("authorization_id"));
	const { user, loading } = useAuthContext();
	const location = useLocation();
	const { isTraveling } = usePageTravel();

	// A page that the visitor left stays mounted during the travel to the home
	// page. A redirect from it pulls the visitor off the home page.
	if (id !== null && !loading && user === null && !isTraveling) {
		return <Navigate to="/login" replace state={signInState(location)} />;
	}

	return (
		<AuthPanel>
			{id === null ? (
				<Notice {...NOTICES.missing} />
			) : (
				user && (
					<Request key={user.id} id={id} email={user.email} leave={leave} />
				)
			)}
		</AuthPanel>
	);
}

function Request({
	id,
	email,
	leave,
}: {
	id: string;
	email: string | null;
	leave: (to: AppAddress) => void;
}) {
	const gateway = useAppAccessGateway();
	const { isTraveling } = usePageTravel();
	const { state, pending, hasFailed, retry, answer } = useAccessRequest(
		gateway,
		id,
		// The page must not pull the visitor off the page that they travel to.
		(to) => {
			if (!isTraveling) leave(to);
		},
	);

	switch (state?.status) {
		case undefined:
			return <LoadingRows label="Loading the request of the app" count={2} />;
		case "open":
			return (
				<AccessRequestCard
					request={state.request}
					email={email}
					pending={pending}
					error={hasFailed ? "Your answer did not reach us. Try again." : null}
					onAnswer={answer}
				/>
			);
		case "leaving":
			return (
				<p role="status" className="text-center text-xl wrap-anywhere">
					Back to {state.to.host}…
				</p>
			);
		case "missing":
		case "unsafe":
		case "rejected":
			return <Notice {...NOTICES[state.status]} />;
		case "failed":
			return (
				<LoadFailure
					text="The request of the app did not load. Check your connection."
					onRetry={retry}
				/>
			);
	}
}

function Notice({ title, text }: { title: string; text: string }) {
	return (
		<div role="alert" className="flex flex-col gap-4">
			<Heading level={1} variant="section" className="text-center">
				{title}
			</Heading>
			<Text font="sans" size="lg" className="text-center">
				{text}
			</Text>
		</div>
	);
}
