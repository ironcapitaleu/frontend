/** A page of the app has no entry in the manifest of the build. */
export class MissingPageCode extends Error {
	/** @param {string} module The module of the page, such as `src/pages/company/CompanyPage.tsx`. */
	constructor(module) {
		super(
			`[MissingPageCode] The manifest of the build has no code of a page, Reason: '${module}'`,
		);
		this.name = "MissingPageCode";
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
 * @throws {MissingPageCode} If the manifest does not name `module`.
 */
export function withPagePreloads(html, manifest, module) {
	if (manifest[module] === undefined) {
		throw new MissingPageCode(module);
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
	return html.replace("</head>", () => `${links}</head>`);
}
