import { createContext, useContext } from "react";

/** Opens the feedback panel. `Layout` provides it. Outside `Layout`, it does nothing. */
export const SendFeedbackContext = createContext<() => void>(() => {});

/** Returns the action that opens the feedback panel, for a "Send feedback" button. */
export function useSendFeedback(): () => void {
	return useContext(SendFeedbackContext);
}
