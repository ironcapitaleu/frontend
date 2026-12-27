import { Navigate } from "react-router";

import { AccountLayout } from "@/components/account/AccountLayout";
import { ApiKeysSection } from "@/components/account/ApiKeysSection";
import { useApiKeyGateway } from "../../contexts/ApiKeyGatewayContext";
import { PROFILE_PATH } from "../../lib/account/paths";

/**
 * The API keys of a signed-in user, at `/account/api-keys`: create a key, see it
 * once, and revoke a key.
 *
 * A signed-out visitor goes to the sign-in page and returns after the sign-in. If
 * the site has no API keys, the page leads to the profile.
 */
export default function ApiKeysPage() {
	const gateway = useApiKeyGateway();

	if (gateway === null) return <Navigate to={PROFILE_PATH} replace />;

	return (
		<AccountLayout>
			{(user) => <ApiKeysSection key={user.id} gateway={gateway} />}
		</AccountLayout>
	);
}
