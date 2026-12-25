import type {
	SavedCompany,
	SavedItemsGateway,
} from "../lib/savedItems/gateway";
import { type SavedListCalls, useSavedList } from "./useSavedList";

const COMPANIES: SavedListCalls<SavedCompany> = {
	idOf: ({ cik }) => cik,
	list: (gateway) => gateway.listCompanies(),
	save: (gateway, { cik }) => gateway.saveCompany(cik),
	remove: (gateway, cik) => gateway.removeCompany(cik),
};

/**
 * Loads the saved companies of the account, removes one, and restores it, as
 * {@link useSavedList} says. The CIK is the ID of a company.
 */
export function useSavedCompanies(gateway: SavedItemsGateway) {
	const { state, retry, remove, restore } = useSavedList(gateway, COMPANIES);
	return { state, retry, remove, restore };
}
