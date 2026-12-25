import { useEffect, useRef } from "react";

import { toast } from "@/components/ui/sonner";
import { useSavedCompany } from "@/hooks/useSavedCompany";
import { localStorageOrNull } from "@/lib/recentStorage";
import type { SavedItemsGateway } from "@/lib/savedItems/gateway";
import {
	readPendingSave,
	storePendingSave,
} from "@/lib/savedItems/pendingSave";
import { SaveButton } from "./SaveButton";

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
 *
 * If the user asked for this save before the sign-in, the button saves the
 * company by itself as soon as it knows the saved items.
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

	// biome-ignore lint/correctness/useExhaustiveDependencies: Only the end of a load runs the save, not a new callback
	useEffect(() => {
		const storage = localStorageOrNull();
		const asked = readPendingSave(storage, Date.now());
		if (pending || asked === null || !("cik" in asked)) return;
		if (asked.cik !== company.cik) return;
		storePendingSave(storage, null, Date.now());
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
