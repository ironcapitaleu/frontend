import { createContext, type ReactNode, useContext } from "react";

import type { AppAccessGateway } from "../lib/appAccess/gateway";
import { supabaseAppAccessGateway } from "../lib/appAccess/supabaseAppAccessGateway";

const AppAccessGatewayContext = createContext<AppAccessGateway | undefined>(
	undefined,
);

/** The module creates it once, because a new gateway object starts a new read. */
const defaultGateway = supabaseAppAccessGateway();

/**
 * Gives its subtree one {@link AppAccessGateway}. Without the prop, it is the gateway of
 * Supabase Auth. A test passes a named fake, the same object on every render.
 */
export function AppAccessGatewayProvider({
	children,
	gateway = defaultGateway,
}: {
	children: ReactNode;
	gateway?: AppAccessGateway;
}) {
	return (
		<AppAccessGatewayContext value={gateway}>
			{children}
		</AppAccessGatewayContext>
	);
}

/**
 * Returns the gateway of the nearest {@link AppAccessGatewayProvider}.
 *
 * @throws Error when used outside an `AppAccessGatewayProvider`.
 */
export function useAppAccessGateway(): AppAccessGateway {
	const gateway = useContext(AppAccessGatewayContext);
	if (gateway === undefined) {
		throw new Error(
			"useAppAccessGateway must be used within an AppAccessGatewayProvider",
		);
	}
	return gateway;
}
