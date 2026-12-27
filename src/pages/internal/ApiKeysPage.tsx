import { Navigate } from "react-router";

import { useAccountUser } from "@/components/account/AccountLayout";
import { ApiKeysSection } from "@/components/account/ApiKeysSection";
import { useApiKeyGateway } from "../../contexts/ApiKeyGatewayContext";
import { PROFILE_PATH } from "../../lib/account/paths";

/**
 * The API keys of a signed-in user, at `/account/api-keys`: create a key, see it
 * once, and revoke a key.
 *
 * If the build has no `VITE_API_URL`, the page leads to the profile.
 */
export default function ApiKeysPage() {
	const { id } = useAccountUser();
	const gateway = useApiKeyGateway();

	if (gateway === null) return <Navigate to={PROFILE_PATH} replace />;

	return <ApiKeysSection key={id} gateway={gateway} />;
}
