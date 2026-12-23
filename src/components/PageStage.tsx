import { type ReactElement, useMemo, useState } from "react";
import { useLocation, useOutlet } from "react-router";

import { PageTravelContext } from "../contexts/PageTravelContext";
import { useTravel } from "../hooks/useTravel";
import { isTravel, isTravelPath } from "../lib/brand/travel";
import { canTravelNow } from "../lib/brand/travelRun";
import { cn } from "../lib/utils";

/** A page with the path it stands at. */
interface StagedPage {
	readonly path: string;
	readonly page: ReactElement | null;
}

/**
 * `PageStage` shows the page of the current route. Between the home page and
 * the screener it keeps both pages on the screen while the mark and the search
 * travel. Then it drops the page the visitor left.
 *
 * During the travel, the page the visitor left takes no input and no focus. A
 * change back to that page turns the travel around from the place it is at.
 * Every other change of page is instant. So is each change under reduced motion,
 * on a scrolled page, or with an open sheet, filter menu, or theme menu.
 */
export function PageStage() {
	const { pathname } = useLocation();
	const page = useOutlet();
	const [current, setCurrent] = useState<StagedPage>({ path: pathname, page });
	const [leaving, setLeaving] = useState<StagedPage | null>(null);
	if (current.path !== pathname) {
		setCurrent({ path: pathname, page });
		setLeaving(
			isTravel(current.path, pathname) && canTravelNow() ? current : null,
		);
	}
	const isTraveling = leaving !== null;

	const whenStill = useTravel(
		isTraveling && isTravelPath(pathname) ? pathname : null,
		() => setLeaving(null),
	);
	const pageTravel = useMemo(
		() => ({ isTraveling, whenStill }),
		[isTraveling, whenStill],
	);

	const pages: StagedPage[] = [{ path: pathname, page }];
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
						key={isTravelPath(staged.path) ? staged.path : "page"}
						data-page={staged.path}
						inert={staged === leaving}
						aria-hidden={staged === leaving || undefined}
						className={
							isTraveling
								? cn(
										"flex flex-col",
										staged.path === "/"
											? "relative z-10 flex-1"
											: "absolute inset-x-0 top-0 overflow-clip",
									)
								: "contents"
						}
					>
						{staged.page}
					</div>
				))}
			</div>
		</PageTravelContext>
	);
}
