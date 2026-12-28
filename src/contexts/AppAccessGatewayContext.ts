import { createContext } from "react";

import type { AppAccessGateway } from "../lib/appAccess/gateway";
import { supabaseAppAccessGateway } from "../lib/appAccess/supabaseAppAccessGateway";

/**
 * The {@link AppAccessGateway} of the subtree. Without a provider, it is the gateway of
 * Supabase Auth. A test gives a named fake. Give the same object on every render,
 * because a new one starts a new load.
 */
export const AppAccessGatewayContext = createContext<AppAccessGateway>(
	supabaseAppAccessGateway(),
);
