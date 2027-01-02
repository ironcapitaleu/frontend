import type { toast } from "sonner";

/**
 * Loads the function that shows a toast, for code that every page holds. Most visitors see no toast.
 *
 * @returns `null` if the code does not load. The action then reports nothing, and its result stays.
 */
export function loadToast(): Promise<typeof toast | null> {
	return import("sonner").then(
		({ toast }) => toast,
		() => null,
	);
}
