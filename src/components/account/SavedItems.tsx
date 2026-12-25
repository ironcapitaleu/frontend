import type { SavedItemsGateway } from "@/lib/savedItems/gateway";
import { SavedCompanies } from "./SavedCompanies";
import { SavedScreens } from "./SavedScreens";

/**
 * Everything that the signed-in account saved: the companies, and the screens
 * below them. Each section loads alone, so a failure of one leaves the other in
 * place.
 *
 * Pass the same `gateway` object on every render, because a new one starts a new
 * load. For another user, also pass a new `key`, because an open toast keeps the
 * old gateway.
 *
 * @throws Error when used outside a `ScreenerSourceProvider`.
 */
export function SavedItems({ gateway }: { gateway: SavedItemsGateway }) {
	return (
		<div className="flex flex-col gap-12">
			<SavedCompanies gateway={gateway} />
			<SavedScreens gateway={gateway} />
		</div>
	);
}
