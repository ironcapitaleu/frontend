import type { ApiUsage, UsageGateway } from "../../../lib/usage/gateway";
import { fakeUsage } from "./usage";

/** A {@link UsageGateway} fake that always resolves `usage`. */
export function alwaysLoadedUsage(usage: ApiUsage = fakeUsage): UsageGateway {
	return { readUsage: async () => usage };
}
