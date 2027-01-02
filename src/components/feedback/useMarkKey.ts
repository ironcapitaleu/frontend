import { useEffect } from "react";

import { isDialogOpen, isShortcut } from "@/lib/feedback/keys";

/** Calls `onMark` when the visitor presses M on the page, while `isOn` is `true`. */
export function useMarkKey(isOn: boolean, onMark: () => void): void {
	useEffect(() => {
		if (!isOn) return;
		const markOnM = (event: KeyboardEvent) => {
			// An open dialog, such as the menu of a phone, keeps its keys.
			if (isShortcut(event, "m") && !isDialogOpen()) {
				event.preventDefault();
				onMark();
			}
		};
		window.addEventListener("keydown", markOnM);
		return () => window.removeEventListener("keydown", markOnM);
	}, [isOn, onMark]);
}
