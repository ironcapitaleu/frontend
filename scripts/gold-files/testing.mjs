import { createHash } from "node:crypto";
import { mkdtemp, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

import { DEV_BUCKET_URL } from "./deliver.mjs";

/** The archive path that {@link pointerFor} names. */
export const ARCHIVE = "releases/2026-12-04-run_1/gold.tar.gz";

/** The URL of the pointer in the bucket of development. */
export const POINTER_URL = `${DEV_BUCKET_URL}/latest.json`;

/** The URL of {@link ARCHIVE} in the bucket of development. */
export const ARCHIVE_URL = `${DEV_BUCKET_URL}/${ARCHIVE}`;

/**
 * Builds the bytes of a small gold file with the schema version.
 *
 * @param {number} schemaVersion
 * @returns {Buffer}
 */
export function goldFile(schemaVersion) {
	return Buffer.from(
		JSON.stringify({ schema_version: schemaVersion, as_of: "2026-12-04" }),
	);
}

/**
 * Builds a gzip-compressed ustar archive of the entries, as `gold-export`
 * writes one.
 *
 * @param {{ path: string, bytes: Buffer }[]} entries
 * @returns {Buffer}
 */
export function tarGz(entries) {
	const blocks = entries.flatMap(({ path, bytes }) => {
		const header = Buffer.alloc(512);
		header.write(path, 0, "utf8");
		header.write("0000644\0", 100, "latin1");
		header.write("0000000\0", 108, "latin1");
		header.write("0000000\0", 116, "latin1");
		header.write(
			`${bytes.length.toString(8).padStart(11, "0")}\0`,
			124,
			"latin1",
		);
		header.write("00000000000\0", 136, "latin1");
		header.write("        ", 148, "latin1");
		header.write("0", 156, "latin1");
		header.write("ustar\u000000", 257, "latin1");
		const sum = header.reduce((total, byte) => total + byte, 0);
		header.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148, "latin1");
		const padding = Buffer.alloc((512 - (bytes.length % 512)) % 512);
		return [header, bytes, padding];
	});
	return gzipSync(Buffer.concat([...blocks, Buffer.alloc(1024)]));
}

/**
 * Returns the SHA-256 of the bytes as 64 lowercase hex characters.
 *
 * @param {Buffer} bytes
 * @returns {string}
 */
export function sha256(bytes) {
	return createHash("sha256").update(bytes).digest("hex");
}

/**
 * Builds the pointer `latest.json` for an archive.
 *
 * @param {Buffer} archive The bytes of the archive.
 * @param {number} files The number of files the pointer names.
 * @returns {object}
 */
export function pointerFor(archive, files) {
	return {
		schema_versions: { companies: 2, company: 2, layouts: 1, screener: 2 },
		as_of: "2026-12-04",
		build_id: "run_1",
		archive: ARCHIVE,
		sha256: sha256(archive),
		files,
	};
}

/**
 * Builds a fetch that answers each URL of the routes with its body, and every
 * other URL with the status 404.
 *
 * @param {Record<string, object | Buffer>} routes A JSON object or the bytes for each URL.
 * @returns {typeof fetch}
 */
export function fakeFetch(routes) {
	return async (url) => {
		const body = routes[url];
		if (body === undefined) {
			return new Response("Not Found", { status: 404 });
		}
		return new Response(Buffer.isBuffer(body) ? body : JSON.stringify(body), {
			status: 200,
		});
	};
}

/** A fetch that fails the test if a build calls it. */
export async function unreachableFetch(url) {
	throw new Error(`The build called fetch for '${url}'`);
}

/** A log that writes nothing. */
export function silentLog() {}

/**
 * Creates an empty folder for a test, and returns the target folder in it.
 *
 * @returns {Promise<string>}
 */
export async function makeTargetDir() {
	const root = await mkdtemp(join(tmpdir(), "gold-files-test-"));
	return join(root, "data");
}

/**
 * Lists the files of a folder and its subfolders, sorted, with `/` as separator.
 *
 * @param {string} dir
 * @returns {Promise<string[]>}
 */
export async function listFiles(dir) {
	const entries = await readdir(dir, { recursive: true, withFileTypes: true });
	return entries
		.filter((entry) => entry.isFile())
		.map((entry) =>
			join(entry.parentPath, entry.name)
				.slice(dir.length + 1)
				.replaceAll("\\", "/"),
		)
		.sort();
}
