/**
 * Rewrites the condition of each media rule of the loaded stylesheets, so a
 * story can show styles that the test browser does not apply. It returns the
 * cleanup that restores every rule.
 */
export function rewriteMediaRules(
	rewrite: (condition: string) => string,
): () => void {
	const changed: [MediaList, string][] = [];
	const visit = (rules: CSSRuleList) => {
		for (const rule of Array.from(rules)) {
			if (rule instanceof CSSMediaRule) {
				const text = rule.media.mediaText;
				const rewritten = rewrite(text);
				if (rewritten !== text) {
					changed.push([rule.media, text]);
					rule.media.mediaText = rewritten;
				}
			}
			if ("cssRules" in rule) visit(rule.cssRules as CSSRuleList);
		}
	};
	const rewriteAll = () => {
		for (const sheet of Array.from(document.styleSheets)) {
			// A stylesheet from another origin hides its rules and throws here.
			try {
				visit(sheet.cssRules);
			} catch {}
		}
	};
	rewriteAll();
	// Vite rewrites a stylesheet when the story loads new classes, which
	// brings back its media rules, so the observer rewrites them again.
	const observer = new MutationObserver(rewriteAll);
	observer.observe(document.head, {
		childList: true,
		subtree: true,
		characterData: true,
	});
	return () => {
		observer.disconnect();
		for (const [media, text] of changed) media.mediaText = text;
	};
}

/**
 * Makes the page match its touch styles. Use it as a story's `beforeEach`. It
 * changes only the stylesheets, so `matchMedia` still reports the real pointer.
 */
export function emulateCoarsePointer(): () => void {
	return rewriteMediaRules((condition) =>
		condition.replaceAll("(pointer: coarse)", "(min-width: 0px)"),
	);
}
