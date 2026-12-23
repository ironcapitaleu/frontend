import {
	type ContextType,
	type ReactElement,
	useContext,
	useMemo,
	useState,
} from "react";
import {
	UNSAFE_LocationContext as LocationContext,
	useOutlet,
} from "react-router";

import { PageTravelContext } from "../contexts/PageTravelContext";
import { useTravel } from "../hooks/useTravel";
import { isTravel } from "../lib/brand/travel";
import { canTravelNow } from "../lib/brand/travelRun";
import { cn } from "../lib/utils";

/** A page with the address it stands at. */
interface StagedPage {
	readonly path: string;
	readonly address: ContextType<typeof LocationContext>;
	readonly page: ReactElement | null;
}

/**
 * `PageStage` shows the page of the current route. Between the home page and
 * any other page it keeps both pages on the screen while the mark travels. Then
 * it drops the page the visitor left.
 *
 * During the travel, the page the visitor left takes no input and no focus, and
 * it still reads its own address, so it neither changes nor redirects. A
 * change back to that page turns the travel around from the place it is at. On
 * the way to the home page, a change to any other page does the same.
 * Every other change of page is instant. So is each change under reduced motion,
 * on a scrolled page, or with an open sheet, filter menu, or theme menu.
 */
export function PageStage() {
	// The router has no public way to give a page an address of its own outside
	// `Routes`, and `Routes` warns inside a route without a "*".
	const address = useContext(LocationContext);
	const { pathname } = address.location;
	const page = useOutlet();
	const shown: StagedPage = { path: pathname, address, page };
	const [current, setCurrent] = useState(shown);
	const [leaving, setLeaving] = useState<StagedPage | null>(null);
	if (current.address !== address) {
		setCurrent(shown);
		if (current.path !== pathname) {
			setLeaving(
				isTravel(current.path, pathname) && canTravelNow() ? current : null,
			);
		}
	}
	const isTraveling = leaving !== null;

	const whenStill = useTravel(isTraveling ? pathname : null, () =>
		setLeaving(null),
	);
	const pageTravel = useMemo(
		() => ({ isTraveling, whenStill }),
		[isTraveling, whenStill],
	);

	const pages: StagedPage[] = [shown];
	if (leaving !== null) pages.push(leaving);
	// A fixed order, because a page that moves in the document restarts its motions.
	pages.sort((a, b) => a.path.length - b.path.length);

	return (
		<PageTravelContext value={pageTravel}>
			<div
				className={isTraveling ? "relative flex flex-1 flex-col" : "contents"}
			>
				{pages.map((staged) => (
					<div
						key={staged.path === "/" ? "home" : "page"}
						data-page={staged.path}
						inert={staged === leaving}
						aria-hidden={staged === leaving || undefined}
						className={
							isTraveling
								? cn(
										"flex flex-col",
										staged.path === "/"
											? "relative z-10 flex-1"
											: "absolute inset-x-0 top-0 min-h-full overflow-clip",
									)
								: "contents"
						}
					>
						<LocationContext value={staged.address}>
							{staged.page}
						</LocationContext>
					</div>
				))}
			</div>
		</PageTravelContext>
	);
}
