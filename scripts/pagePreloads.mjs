/** The manifest of the build does not name a module that the HTML needs. */
export class MissingModuleCode extends Error {
	/** @param {string} module The path of the module, such as `src/pages/company/CompanyPage.tsx`. */
	constructor(module) {
		super(
			`[MissingModuleCode] The manifest of the build does not name a module, Reason: '${module}'`,
		);
		this.name = "MissingModuleCode";
	}
}

/** The HTML has no place for a tag. */
export class MissingHtmlEnd extends Error {
	/** @param {string} end The missing end tag, such as `</body>`. */
	constructor(end) {
		super(`[MissingHtmlEnd] The HTML has no place for a tag, Reason: '${end}'`);
		this.name = "MissingHtmlEnd";
	}
}

/**
 * Returns `html` with one link for each code file that `module` needs and the first file of the app
 * does not hold. The browser then loads them next to the first file, not after it.
 *
 * @param {string} html The text of the built `index.html`.
 * @param {Record<string, { file: string, imports?: string[], isEntry?: boolean }>} manifest
 *   The manifest that Vite writes.
 * @param {string} module
 * @returns {string}
 * @throws {MissingModuleCode} If the manifest does not name `module`.
 * @throws {MissingHtmlEnd} If `html` has no end tag for the place.
 */
export function withPagePreloads(html, manifest, module) {
	if (manifest[module] === undefined) {
		throw new MissingModuleCode(module);
	}
	const found = new Set();
	const visit = (key) => {
		const { file, imports = [], isEntry = false } = manifest[key];
		if (isEntry || found.has(file)) return;
		found.add(file);
		imports.forEach(visit);
	};
	visit(module);
	const links = [...found]
		.map((file) => `<link rel="modulepreload" crossorigin href="/${file}">`)
		.join("");
	return withTags(html, links, "</head>");
}

/**
 * Returns `html` with the script of the entry `module` at the end of the body. The script runs as
 * soon as it is there, and does not wait for the code of the app.
 *
 * @param {string} html The text of the built `index.html`.
 * @param {Record<string, { file: string }>} manifest The manifest that Vite writes.
 * @param {string} module
 * @returns {string}
 * @throws {MissingModuleCode} If the manifest does not name `module`.
 * @throws {MissingHtmlEnd} If `html` has no end tag for the place.
 */
export function withEarlyScript(html, manifest, module) {
	if (manifest[module] === undefined) {
		throw new MissingModuleCode(module);
	}
	const script = `<script type="module" async fetchpriority="high" crossorigin src="/${manifest[module].file}"></script>`;
	return withTags(html, script, "</body>");
}

/** Returns `html` with `tags` right before the end tag `end`. */
function withTags(html, tags, end) {
	if (!html.includes(end)) {
		throw new MissingHtmlEnd(end);
	}
	return html.replace(end, () => `${tags}${end}`);
}
