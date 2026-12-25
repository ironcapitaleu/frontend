import { createServer } from "vite";

/**
 * Loads modules of the app in a step of the build, and passes them to `use`. Vite loads them, because
 * they read TypeScript, the `@/` paths, and `import.meta.glob`. The modules work only until `use` ends.
 *
 * @template T
 * @param {string[]} paths The paths from the root of the repository, such as `/src/lib/head/pageHead.ts`.
 * @param {(...modules: Record<string, any>[]) => T | Promise<T>} use
 * @returns {Promise<T>}
 */
export async function withAppModules(paths, use) {
	const vite = await createServer({
		mode: "production",
		appType: "custom",
		logLevel: "error",
		// Without `watch: null`, Vite watches every file of the project, with all data files.
		server: { middlewareMode: true, hmr: false, ws: false, watch: null },
	});
	try {
		const modules = await Promise.all(
			paths.map((path) => vite.ssrLoadModule(path)),
		);
		return await use(...modules);
	} finally {
		await vite.close();
	}
}
