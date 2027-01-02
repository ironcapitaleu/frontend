import { createContext, type ReactNode, useContext } from "react";

import type { ApiKeyGateway } from "../lib/apiKeys/gateway";
import { httpApiKeyGateway } from "../lib/apiKeys/httpApiKeyGateway";
import { supabaseTokenOnDemand } from "../lib/auth/supabaseOnDemand";

const ApiKeyGatewayContext = createContext<ApiKeyGateway | null | undefined>(
	undefined,
);

/** Returns the gateway of the API at `apiUrl`, or `null` if there is no address. */
export function apiKeyGatewayAt(
	apiUrl: string | undefined,
): ApiKeyGateway | null {
	return apiUrl ? httpApiKeyGateway(apiUrl, supabaseTokenOnDemand) : null;
}

/** The production gateway. The module creates it once, because a new one starts a new load. */
const defaultGateway = apiKeyGatewayAt(import.meta.env.VITE_API_URL);

/**
 * Gives its subtree one {@link ApiKeyGateway}, or `null` if this build of the site
 * has no API address in `VITE_API_URL`. The site then hides the API keys.
 *
 * A test passes a named fake through the `gateway` prop. Pass the same object on
 * every render, because a new one starts a new load.
 */
export function ApiKeyGatewayProvider({
	children,
	gateway = defaultGateway,
}: {
	children: ReactNode;
	gateway?: ApiKeyGateway | null;
}) {
	return (
		<ApiKeyGatewayContext.Provider value={gateway}>
			{children}
		</ApiKeyGatewayContext.Provider>
	);
}

/**
 * Returns the gateway of the nearest {@link ApiKeyGatewayProvider}, or `null` if
 * the site has no API keys.
 *
 * @throws Error when used outside an `ApiKeyGatewayProvider`.
 */
export function useApiKeyGateway(): ApiKeyGateway | null {
	const gateway = useContext(ApiKeyGatewayContext);
	if (gateway === undefined) {
		throw new Error(
			"useApiKeyGateway must be used within an ApiKeyGatewayProvider",
		);
	}
	return gateway;
}
