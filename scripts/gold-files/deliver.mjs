import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { cp, mkdir, mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip } from "node:zlib";

import {
	ExcessiveFileCount,
	FailedDownload,
	GoldFilesFailure,
	InvalidArchive,
	InvalidPointer,
	UnexpectedArchiveDigest,
	UnexpectedSchemaVersion,
} from "./errors.mjs";
import { PAGES_FILE_LIMIT, countFiles } from "./fileCount.mjs";
import { readTarEntries } from "./tar.mjs";

/** The public bucket that holds the releases of the gold files of development. */
export const DEV_BUCKET_URL =
	"https://storage.googleapis.com/arkad-dev-516509-gold-files";

/** The schema versions that the frontend reads, by kind of gold file. */
export const KNOWN_SCHEMA_VERSIONS = {
	companies: [2],
	company: [2, 3, 4],
	layouts: [1],
	screener: [2, 3, 4],
};

/** The kinds that every release holds. */
const REQUIRED_KINDS = ["companies", "company", "screener"];
/** The kinds that a release can leave out. */
const OPTIONAL_KINDS = ["layouts"];
/** The files, other than company files, that every release holds. */
const LIST_FILES = ["companies.json", "screener.json"];
const SERVED_PATH =
	/^(companies\.json|screener\.json|layouts\.json|companies\/\d{10}\.json)$/;
const ARCHIVE_PATH = /^releases\/[A-Za-z0-9._-]+\/gold\.tar\.gz$/;
const POINTER_TIMEOUT_MS = 30_000;
const ARCHIVE_TIMEOUT_MS = 600_000;

/**
 * Picks where the gold files of a build come from, by the branch that
 * Cloudflare Pages builds.
 *
 * - `main` and `dev`: the bucket of development. A failure fails the build, so
 *   Pages keeps the last good deployment.
 * - No branch, a local or CI build: the fixtures.
 * - Any other branch, a preview: the bucket of development, and the fixtures
 *   if the download or a check fails.
 *
 * @param {string | undefined} branch The value of `CF_PAGES_BRANCH`.
 * @returns {{ source: "bucket" | "fixtures", fallBackToFixtures: boolean }}
 */
export function chooseSource(branch) {
	if (branch === undefined || branch === "") {
		return { source: "fixtures", fallBackToFixtures: false };
	}
	const needsRealData = branch === "main" || branch === "dev";
	return { source: "bucket", fallBackToFixtures: !needsRealData };
}

/**
 * Puts the gold files of one build into the target folder, such as
 * `public/data/`.
 *
 * From the bucket, it reads the pointer `latest.json`, downloads the archive
 * the pointer names, checks its SHA-256 and each schema version, and unpacks
 * the files. It writes the files to a sibling folder first and swaps the
 * folders at the end, so a failure leaves no partial target.
 *
 * @param {object} options
 * @param {string | undefined} options.branch The value of `CF_PAGES_BRANCH`.
 * @param {typeof fetch} options.fetch The HTTP client.
 * @param {string} options.targetDir The folder the site serves as `/data/`.
 * @param {string} options.fixturesDir The folder of the gold fixtures.
 * @param {(level: string, event: string, message: string, context: object) => void} options.log
 *   Writes one log event.
 * @returns {Promise<{ source: "bucket" | "fixtures", files: number }>} Where
 *   the files came from, and their number.
 * @throws {GoldFilesFailure} If the bucket is the source, a download or a check
 *   fails, and the branch has no fallback.
 */
export async function deliverGoldFiles({
	branch,
	fetch,
	targetDir,
	fixturesDir,
	log,
}) {
	const { source, fallBackToFixtures } = chooseSource(branch);
	log("info", "gold_files_source", "Picked the source of the gold files", {
		branch: branch ?? null,
		source,
	});
	if (source === "fixtures") {
		return copyFixtures(fixturesDir, targetDir);
	}
	try {
		return await unpackLatestRelease(fetch, targetDir, log);
	} catch (error) {
		if (!fallBackToFixtures) {
			throw error;
		}
		log(
			"warn",
			"gold_files_fallback",
			"A preview build uses the fixtures, because the release failed",
			{ branch, error: error instanceof Error ? error.message : `${error}` },
		);
		return copyFixtures(fixturesDir, targetDir);
	}
}

async function copyFixtures(fixturesDir, targetDir) {
	await rm(targetDir, { recursive: true, force: true });
	await cp(fixturesDir, targetDir, { recursive: true });
	return { source: "fixtures", files: await countFiles(targetDir) };
}

async function unpackLatestRelease(fetch, targetDir, log) {
	const response = await download(
		fetch,
		`${DEV_BUCKET_URL}/latest.json`,
		POINTER_TIMEOUT_MS,
	);
	let body = null;
	try {
		body = await response.json();
	} catch (error) {
		throw new InvalidPointer(`The body is not JSON: ${error.message}`);
	}
	const pointer = parsePointer(body);
	checkSchemaVersions(pointer.schema_versions);
	if (pointer.files > PAGES_FILE_LIMIT) {
		throw new ExcessiveFileCount(
			"The release",
			pointer.files,
			PAGES_FILE_LIMIT,
		);
	}
	log("info", "gold_files_release", "Read the pointer of the latest release", {
		as_of: pointer.as_of,
		build_id: pointer.build_id,
		archive: pointer.archive,
		files: pointer.files,
	});

	const tempDir = await mkdtemp(join(tmpdir(), "gold-files-"));
	const stagingDir = `${targetDir}.partial`;
	try {
		const archivePath = join(tempDir, "gold.tar.gz");
		const digest = await downloadToFile(
			fetch,
			`${DEV_BUCKET_URL}/${pointer.archive}`,
			archivePath,
		);
		if (digest !== pointer.sha256) {
			throw new UnexpectedArchiveDigest(pointer.sha256, digest);
		}
		await rm(stagingDir, { recursive: true, force: true });
		const listFiles =
			"layouts" in pointer.schema_versions
				? [...LIST_FILES, "layouts.json"]
				: LIST_FILES;
		const files = await unpackArchive(archivePath, stagingDir, listFiles);
		if (files !== pointer.files) {
			throw new InvalidArchive(
				`The archive holds ${files} files, the pointer names ${pointer.files}`,
			);
		}
		await rm(targetDir, { recursive: true, force: true });
		await rename(stagingDir, targetDir);
		return { source: "bucket", files };
	} finally {
		await rm(stagingDir, { recursive: true, force: true });
		await rm(tempDir, { recursive: true, force: true });
	}
}

async function download(fetch, url, timeoutMs) {
	let response = null;
	try {
		response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
	} catch (error) {
		throw new FailedDownload(url, error.message);
	}
	if (!response.ok || response.body === null) {
		throw new FailedDownload(url, `HTTP status ${response.status}`);
	}
	return response;
}

async function downloadToFile(fetch, url, path) {
	const response = await download(fetch, url, ARCHIVE_TIMEOUT_MS);
	const hash = createHash("sha256");
	try {
		await pipeline(
			Readable.fromWeb(response.body),
			async function* (chunks) {
				for await (const chunk of chunks) {
					hash.update(chunk);
					yield chunk;
				}
			},
			createWriteStream(path),
		);
	} catch (error) {
		throw new FailedDownload(url, error.message);
	}
	return hash.digest("hex");
}

async function unpackArchive(archivePath, stagingDir, listFiles) {
	const seen = new Set();
	try {
		await pipeline(
			createReadStream(archivePath),
			createGunzip(),
			async (tarStream) => {
				for await (const { path, bytes } of readTarEntries(tarStream)) {
					checkEntry(path, bytes, seen);
					const filePath = join(stagingDir, path);
					await mkdir(dirname(filePath), { recursive: true });
					await writeFile(filePath, bytes);
				}
			},
		);
	} catch (error) {
		throw error instanceof GoldFilesFailure
			? error
			: new InvalidArchive(error.message);
	}
	for (const listFile of listFiles) {
		if (!seen.has(listFile)) {
			throw new InvalidArchive(`The archive holds no '${listFile}'`);
		}
	}
	return seen.size;
}

function checkEntry(path, bytes, seen) {
	if (!SERVED_PATH.test(path)) {
		throw new InvalidArchive(`Entry '${path}' is not a path the site serves`);
	}
	if (seen.has(path)) {
		throw new InvalidArchive(`Entry '${path}' appears twice`);
	}
	seen.add(path);
	let body = null;
	try {
		body = JSON.parse(bytes.toString("utf8"));
	} catch (error) {
		throw new InvalidArchive(`Entry '${path}' is not JSON: ${error.message}`);
	}
	if (!KNOWN_SCHEMA_VERSIONS[kindOf(path)].includes(body?.schema_version)) {
		throw new UnexpectedSchemaVersion(
			`File '${path}' has the schema version ${body?.schema_version}`,
		);
	}
}

/** Returns the kind of the gold file at the served `path`. */
function kindOf(path) {
	if (path === "companies.json") {
		return "companies";
	}
	if (path === "screener.json") {
		return "screener";
	}
	if (path === "layouts.json") {
		return "layouts";
	}
	return "company";
}

function parsePointer(pointer) {
	if (typeof pointer !== "object" || pointer === null) {
		throw new InvalidPointer("The body is not a JSON object");
	}
	const checks = [
		[
			"archive",
			(value) => typeof value === "string" && ARCHIVE_PATH.test(value),
		],
		[
			"sha256",
			(value) => typeof value === "string" && /^[0-9a-f]{64}$/.test(value),
		],
		["files", (value) => Number.isInteger(value) && value > 0],
		["as_of", (value) => typeof value === "string"],
		["build_id", (value) => typeof value === "string"],
		["schema_versions", (value) => typeof value === "object" && value !== null],
	];
	for (const [field, isValid] of checks) {
		if (!isValid(pointer[field])) {
			throw new InvalidPointer(`The field '${field}' is missing or malformed`);
		}
	}
	return pointer;
}

function checkSchemaVersions(schemaVersions) {
	const kinds = Object.keys(schemaVersions).sort();
	const required = kinds.filter((kind) => !OPTIONAL_KINDS.includes(kind));
	if (required.join(",") !== REQUIRED_KINDS.join(",")) {
		throw new InvalidPointer(
			`The field 'schema_versions' names the kinds '${kinds.join(", ")}', expected '${REQUIRED_KINDS.join(", ")}' and optionally '${OPTIONAL_KINDS.join(", ")}'`,
		);
	}
	for (const kind of kinds) {
		if (!KNOWN_SCHEMA_VERSIONS[kind].includes(schemaVersions[kind])) {
			throw new UnexpectedSchemaVersion(
				`The kind '${kind}' has the schema version ${schemaVersions[kind]}`,
			);
		}
	}
}
