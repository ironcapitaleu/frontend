import type { ReactNode } from "react";
import { Link } from "react-router";

import { Logo } from "@/components/ui/logo";

/**
 * A narrow column, centered on the page, with the mark over the name above its
 * children. It holds one step of the sign-in flow.
 */
export function AuthPanel({ children }: { children: ReactNode }) {
	return (
		<div className="flex-1 flex flex-col items-center justify-center px-6 py-12 lg:px-8">
			<div className="w-full max-w-sm flex flex-col gap-8">
				<Link
					to="/"
					aria-label="Arkadic home"
					className="self-center rounded-md"
				>
					<Logo arrangement="stacked" size={64} motion="hover" />
				</Link>
				{children}
			</div>
		</div>
	);
}
