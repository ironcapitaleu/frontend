import { Text } from "@/components/ui/text";
import type { TabPanelProps } from "./index";

/** The panel of a tab whose cards are not built. It names the tab and draws no card. */
export function EmptyPanel({ tab }: TabPanelProps) {
	return (
		<Text font="sans" size="lg" className="text-left text-muted-foreground">
			The {tab.label} tab has no cards yet.
		</Text>
	);
}
