import { BookmarkIcon } from "lucide-react";
import { useRef } from "react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { useSavedCompany } from "@/hooks/useSavedCompany";
import type { SavedItemsGateway } from "@/lib/savedItems/gateway";
import { cn } from "@/lib/utils";

/** Props for {@link SaveCompanyButton}. */
export interface SaveCompanyButtonProps {
	/** Pass the same object on every render, because a new one starts a new load. */
	gateway: SavedItemsGateway;
	/** The `cik` has ten digits, such as `0000320193`. */
	company: { cik: string; name: string };
}

/**
 * The button that saves a company to the account of the signed-in user, and
 * removes a saved one. It reads "Save" or "Saved", and a toast reports each
 * change. The toast of a failure offers "Try again".
 */
export function SaveCompanyButton({
	gateway,
	company,
}: SaveCompanyButtonProps) {
	const { saved, pending, change } = useSavedCompany(gateway, company.cik);

	const failureToast = useRef<string | number | null>(null);

	const changeAndReport = async (toSaved: boolean) => {
		// An old "Try again" can undo a newer change.
		if (failureToast.current !== null) toast.dismiss(failureToast.current);
		failureToast.current = null;
		if (await change(toSaved)) {
			toast.success(`${company.name} is ${toSaved ? "saved" : "removed"}.`);
			return;
		}
		failureToast.current = toast.error(
			`${company.name} was not ${toSaved ? "saved" : "removed"}.`,
			{
				action: {
					label: "Try again",
					onClick: () => {
						// A closing toast still takes a click for a moment.
						if (failureToast.current !== null) changeAndReport(toSaved);
					},
				},
			},
		);
	};

	return (
		<Button
			variant="outline"
			size="lg"
			className={cn(
				"pointer-coarse:min-h-11",
				// .btn-tactile sits outside the Tailwind layers, so a pending button leaves it off.
				pending ? "pointer-events-none opacity-50" : "btn-tactile",
			)}
			aria-label={
				saved ? `Saved. Remove ${company.name}` : `Save ${company.name}`
			}
			disabled={pending}
			// Without this prop, the button loses the focus each time a change runs.
			focusableWhenDisabled
			onClick={() => changeAndReport(!saved)}
		>
			<BookmarkIcon
				data-icon="inline-start"
				className={cn(saved && "fill-current")}
			/>
			{saved ? "Saved" : "Save"}
		</Button>
	);
}
