import { createContext, type ReactNode, useContext } from "react";

import { supabaseTokenOnDemand } from "../lib/auth/supabaseOnDemand";
import type { UsageGateway } from "../lib/usage/gateway";
import { httpUsageGateway } from "../lib/usage/httpUsageGateway";

const UsageGatewayContext = createContext<UsageGateway | null | undefined>(
	undefined,
);

/** Returns the gateway of the API at `apiUrl`, or `null` if there is no address. */
export function usageGatewayAt(
	apiUrl: string | undefined,
): UsageGateway | null {
	return apiUrl ? httpUsageGateway(apiUrl, supabaseTokenOnDemand) : null;
}

/** The production gateway. The module creates it once, because a new one starts a new load. */
const defaultGateway = usageGatewayAt(import.meta.env.VITE_API_URL);

/**
 * Gives its subtree one {@link UsageGateway}, or `null` if this build of the site
 * has no API address in `VITE_API_URL`. The site then hides the usage.
 *
 * A test passes a named fake through the `gateway` prop. Pass the same object on
 * every render, because a new one starts a new load.
 */
export function UsageGatewayProvider({
	children,
	gateway = defaultGateway,
}: {
	children: ReactNode;
	gateway?: UsageGateway | null;
}) {
	return (
		<UsageGatewayContext.Provider value={gateway}>
			{children}
		</UsageGatewayContext.Provider>
	);
}

/**
 * Returns the gateway of the nearest {@link UsageGatewayProvider}, or `null` if
 * the site has no API.
 *
 * @throws Error when used outside a `UsageGatewayProvider`.
 */
export function useUsageGateway(): UsageGateway | null {
	const gateway = useContext(UsageGatewayContext);
	if (gateway === undefined) {
		throw new Error(
			"useUsageGateway must be used within a UsageGatewayProvider",
		);
	}
	return gateway;
}
