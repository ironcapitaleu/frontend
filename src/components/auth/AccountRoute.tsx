import type { ReactNode } from "react";
import { Navigate } from "react-router";

import { useAuthContext } from "../../contexts/AuthContext";

/**
 * Shows `children`, a page of the sign-in or of the account. If the site has no
 * accounts, it leads to the home page instead.
 */
export function AccountRoute({ children }: { children: ReactNode }) {
	const { hasAccounts } = useAuthContext();

	return hasAccounts ? children : <Navigate to="/" replace />;
}
