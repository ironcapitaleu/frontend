import { Navigate, Outlet, useLocation, useOutletContext } from "react-router";

import { Heading } from "@/components/ui/heading";
import { useApiKeyGateway } from "@/contexts/ApiKeyGatewayContext";
import { useAuthContext } from "@/contexts/AuthContext";
import { usePageTravel } from "@/contexts/PageTravelContext";
import type { AuthUser } from "@/lib/auth/gateway";
import { signInState } from "@/lib/auth/returnPath";
import { AccountTabs } from "./AccountTabs";

/**
 * The layout route of the account area: the title, the tabs, and the page of the
 * current address. The frame stays mounted on a tab change, so the link of the
 * tab keeps the keyboard focus. A page reads the user with {@link useAccountUser}.
 *
 * If the build has no `VITE_API_URL`, the profile is the only page, and the frame
 * shows no tabs.
 *
 * A signed-out visitor goes to the sign-in page and returns after the sign-in.
 * While the first lookup of the user runs, the page shows its title alone.
 */
export function AccountLayout() {
	const { user, loading } = useAuthContext();
	const hasApiKeys = useApiKeyGateway() !== null;
	const location = useLocation();
	const { isTraveling } = usePageTravel();

	// A page that the visitor left stays mounted during the travel to the home
	// page. A redirect from it pulls the visitor off the home page.
	if (!loading && user === null && !isTraveling) {
		return <Navigate to="/login" replace state={signInState(location)} />;
	}

	return (
		<div className="w-full max-w-6xl mx-auto px-4 py-10 flex flex-col gap-9">
			<Heading level={1} variant="hero" className="text-4xl md:text-5xl">
				Account
			</Heading>
			{user && hasApiKeys && <AccountTabs />}
			{user && <Outlet context={user} />}
		</div>
	);
}

/**
 * Returns the signed-in user to a page inside {@link AccountLayout}.
 *
 * @throws Error when used outside an `AccountLayout`.
 */
export function useAccountUser(): AuthUser {
	const user = useOutletContext<AuthUser | null>();
	if (!user) {
		throw new Error("useAccountUser must be used within an AccountLayout");
	}
	return user;
}
