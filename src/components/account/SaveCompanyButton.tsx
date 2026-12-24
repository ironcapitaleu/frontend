import { useEffect } from "react";

import { toast } from "@/components/ui/sonner";
import { useSavedCompany } from "@/hooks/useSavedCompany";
import type { SavedItemsGateway } from "@/lib/savedItems/gateway";
import {
	readPendingSave,
	storePendingSave,
} from "@/lib/savedItems/pendingSave";
import { SaveButton } from "./SaveButton";

/** Props for {@link SaveCompanyButton}. */
export interface SaveCompanyButtonProps {
	gateway: SavedItemsGateway;
	company: { cik: string; name: string };
}

/**
 * The button that saves a company to the account of the signed-in user, and
 * removes a saved one. It reads "Save" or "Saved", and a toast reports each
 * change. The toast of a failure offers "Try again".
 *
 * If the user asked for this save before the sign-in, the button saves the
 * company by itself as soon as it knows the saved items.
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

	// biome-ignore lint/correctness/useExhaustiveDependencies: Only the end of a load runs the save, not a new callback
	useEffect(() => {
		if (pending || readPendingSave()?.cik !== company.cik) return;
		storePendingSave(null);
		changeAndReport(true);
	}, [pending, company.cik]);

	return (
		<SaveButton
			name={company.name}
			saved={saved}
			disabled={pending}
			onClick={() => changeAndReport(!saved)}
		/>
	);
}
