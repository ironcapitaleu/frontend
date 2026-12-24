import type {
	SavedCompany,
	SavedItemsGateway,
} from "../../../lib/savedItems/gateway";

/** A {@link SavedItemsGateway} fake that starts with `companies` and keeps each change in memory. */
export function inMemorySavedItems(
	companies: readonly SavedCompany[] = [],
): SavedItemsGateway {
	let held = companies;
	return {
		listCompanies: async () => held,
		saveCompany: async (cik) => {
			if (held.some((company) => company.cik === cik)) return;
			held = [{ cik, savedAt: new Date("2026-12-24T12:00:00Z") }, ...held];
		},
		removeCompany: async (cik) => {
			held = held.filter((company) => company.cik !== cik);
		},
	};
}
