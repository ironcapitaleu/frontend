import type { ReactNode } from "react";

import { CardTitle } from "@/components/ui/card";

/** Props for {@link AccountCardTitle}. */
export interface AccountCardTitleProps {
	children: ReactNode;
}

/**
 * The title of a card in the account area, as a heading of level 2.
 *
 * Render it inside a `CardHeader`.
 */
export function AccountCardTitle({ children }: AccountCardTitleProps) {
	return (
		<CardTitle>
			<h2 className="font-serif text-xl font-normal">{children}</h2>
		</CardTitle>
	);
}
