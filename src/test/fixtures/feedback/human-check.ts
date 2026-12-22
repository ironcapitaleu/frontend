import type { HumanCheck } from "../../../lib/feedback/server/ports";

/** A {@link HumanCheck} fake that takes every token as human. */
export const alwaysHumanCheck: HumanCheck = {
	verify: async () => true,
};

/** A {@link HumanCheck} fake that refuses every token. */
export const alwaysBotCheck: HumanCheck = {
	verify: async () => false,
};
