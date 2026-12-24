import { BookmarkIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/sonner";
import { useSavedCompany } from "@/hooks/useSavedCompany";
import type { SavedItemsGateway } from "@/lib/savedItems/gateway";
import { cn } from "@/lib/utils";

/** Props for {@link SaveCompanyButton}. */
export interface SaveCompanyButtonProps {
	gateway: SavedItemsGateway;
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

	const changeAndReport = async (toSaved: boolean) => {
		if (await change(toSaved)) {
			toast.success(`${company.name} is ${toSaved ? "saved" : "removed"}.`);
			return;
		}
		toast.error(`${company.name} was not ${toSaved ? "saved" : "removed"}.`, {
			action: { label: "Try again", onClick: () => changeAndReport(toSaved) },
		});
	};

	return (
		<Button
			variant="outline"
			size="lg"
			className="btn-tactile aria-disabled:opacity-50"
			aria-label={
				saved ? `Saved. Remove ${company.name}` : `Save ${company.name}`
			}
			disabled={pending}
			// Without it, the focus is lost each time a change runs.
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
