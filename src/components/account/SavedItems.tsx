import { useScreenerSnapshot } from "@/hooks/useScreenerSnapshot";
import type { SavedItemsGateway } from "@/lib/savedItems/gateway";
import { SavedCompanies } from "./SavedCompanies";
import { SavedScreens } from "./SavedScreens";

/**
 * Everything that the signed-in account saved: the companies, and the screens
 * below them. If one list does not load, the other stays in place. Both sections
 * share one load of the screener data, so "Try again" in one of them brings the
 * figures back in both.
 *
 * Pass the same `gateway` object on every render, because a new one starts a new
 * load. For another user, also pass a new `key`, because an open toast keeps the
 * old gateway.
 *
 * @throws Error when used outside a `ScreenerSourceProvider`.
 */
export function SavedItems({ gateway }: { gateway: SavedItemsGateway }) {
	const figures = useScreenerSnapshot();

	return (
		<div className="flex flex-col gap-12">
			<SavedCompanies gateway={gateway} figures={figures} />
			<SavedScreens gateway={gateway} figures={figures} />
		</div>
	);
}
