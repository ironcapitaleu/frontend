import { Navigate } from "react-router";

import { useAccountUser } from "@/components/account/AccountLayout";
import { UsageSection } from "@/components/account/UsageSection";
import { useUsageGateway } from "../../contexts/UsageGatewayContext";
import { PROFILE_PATH } from "../../lib/account/paths";

/**
 * The API calls of a signed-in user, at `/account/usage`: the calls left today, the
 * limits of the plan, the calls per API key, and a chart of the last 30 days.
 *
 * If the build has no `VITE_API_URL`, the page leads to the profile.
 */
export default function UsagePage() {
	const { id } = useAccountUser();
	const gateway = useUsageGateway();

	if (gateway === null) return <Navigate to={PROFILE_PATH} replace />;

	return <UsageSection key={id} gateway={gateway} />;
}
