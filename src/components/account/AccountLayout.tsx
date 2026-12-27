import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router";

import { Heading } from "@/components/ui/heading";
import { useApiKeyGateway } from "@/contexts/ApiKeyGatewayContext";
import { useAuthContext } from "@/contexts/AuthContext";
import { usePageTravel } from "@/contexts/PageTravelContext";
import type { AuthUser } from "@/lib/auth/gateway";
import { signInState } from "@/lib/auth/returnPath";
import { AccountTabs } from "./AccountTabs";

/**
 * The frame of each page of the account area: the title, the tabs, and the
 * content that `children` returns for the signed-in user. If the site has no API
 * keys, the profile is the only page, and the frame shows no tabs.
 *
 * A signed-out visitor goes to the sign-in page and returns after the sign-in.
 * While the first lookup of the user runs, the page shows its title alone.
 */
export function AccountLayout({
	children,
}: {
	children: (user: AuthUser) => ReactNode;
}) {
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
			{user && children(user)}
		</div>
	);
}
