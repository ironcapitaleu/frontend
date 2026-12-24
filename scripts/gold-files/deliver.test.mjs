import { mkdir, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { describe, expect, it } from "vitest";

import { chooseSource, deliverGoldFiles } from "./deliver.mjs";
import {
	ARCHIVE_URL,
	POINTER_URL,
	fakeFetch,
	goldFile,
	listFiles,
	makeTargetDir,
	pointerFor,
	sha256,
	silentLog,
	tarGz,
	unreachableFetch,
} from "./testing.mjs";

const FIXTURES_DIR = "scripts/gold-files/fixtures";
const FIXTURE_PATHS = [
	"companies.json",
	"companies/0000320193.json",
	"companies/0000789019.json",
	"companies/0001018724.json",
	"companies/0001045810.json",
	"companies/0001326801.json",
	"companies/0001652044.json",
	"layouts.json",
	"screener.json",
];

function goodEntries() {
	return [
		{ path: "companies.json", bytes: goldFile(2) },
		{ path: "screener.json", bytes: goldFile(2) },
		{ path: "companies/0000320193.json", bytes: goldFile(2) },
	];
}

function releaseRoutes(entries, editPointer = (pointer) => pointer) {
	const archive = tarGz(entries);
	return {
		[POINTER_URL]: editPointer(pointerFor(archive, entries.length)),
		[ARCHIVE_URL]: archive,
	};
}

async function deliver(branch, fetch, targetDir) {
	return deliverGoldFiles({
		branch,
		fetch,
		targetDir,
		fixturesDir: FIXTURES_DIR,
		log: silentLog,
	});
}

async function failureOf(promise) {
	return promise.then(
		() => "no failure",
		(error) => error.message,
	);
}

describe("chooseSource", () => {
	it("should read the bucket without a fallback when the branch is dev", () => {
		const branch = "dev";

		const expectedResult = { source: "bucket", fallBackToFixtures: false };

		const result = chooseSource(branch);

		expect(result).toEqual(expectedResult);
	});

	it("should read the bucket with the fixtures as fallback when the branch is a preview", () => {
		const branch = "feat/gold-files-in-build";

		const expectedResult = { source: "bucket", fallBackToFixtures: true };

		const result = chooseSource(branch);

		expect(result).toEqual(expectedResult);
	});

	it("should read the bucket without a fallback when the branch is main", () => {
		const branch = "main";

		const expectedResult = { source: "bucket", fallBackToFixtures: false };

		const result = chooseSource(branch);

		expect(result).toEqual(expectedResult);
	});

	it("should use the fixtures when no branch is set", () => {
		const branch = undefined;

		const expectedResult = { source: "fixtures", fallBackToFixtures: false };

		const result = chooseSource(branch);

		expect(result).toEqual(expectedResult);
	});
});

describe("deliverGoldFiles", () => {
	it("should report the bucket and the file count when the dev archive is good", async () => {
		const fetch = fakeFetch(releaseRoutes(goodEntries()));
		const targetDir = await makeTargetDir();

		const expectedResult = { source: "bucket", files: 3 };

		const result = await deliver("dev", fetch, targetDir);

		expect(result).toEqual(expectedResult);
	});

	it("should unpack each file of the archive when the dev archive is good", async () => {
		const fetch = fakeFetch(releaseRoutes(goodEntries()));
		const targetDir = await makeTargetDir();

		const expectedResult = [
			"companies.json",
			"companies/0000320193.json",
			"screener.json",
		];

		await deliver("dev", fetch, targetDir);
		const result = await listFiles(targetDir);

		expect(result).toEqual(expectedResult);
	});

	it("should replace the files of an earlier build when the dev archive is good", async () => {
		const fetch = fakeFetch(releaseRoutes(goodEntries()));
		const targetDir = await makeTargetDir();
		await mkdir(join(targetDir, "companies"), { recursive: true });
		await writeFile(join(targetDir, "companies/0000000001.json"), "{}");

		const expectedResult = [
			"companies.json",
			"companies/0000320193.json",
			"screener.json",
		];

		await deliver("dev", fetch, targetDir);
		const result = await listFiles(targetDir);

		expect(result).toEqual(expectedResult);
	});

	it("should fail the build when the dev pointer names an archive that is missing", async () => {
		const routes = releaseRoutes(goodEntries());
		delete routes[ARCHIVE_URL];
		const targetDir = await makeTargetDir();

		const expectedResult = `[FailedDownload] Failed to download '${ARCHIVE_URL}', Reason: 'HTTP status 404'`;

		const result = await failureOf(
			deliver("dev", fakeFetch(routes), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should fail the build when the dev bucket has no pointer", async () => {
		const targetDir = await makeTargetDir();

		const expectedResult = `[FailedDownload] Failed to download '${POINTER_URL}', Reason: 'HTTP status 404'`;

		const result = await failureOf(deliver("dev", fakeFetch({}), targetDir));

		expect(result).toBe(expectedResult);
	});

	it("should fail the build when the dev pointer names an unknown schema version", async () => {
		const routes = releaseRoutes(goodEntries(), (pointer) => ({
			...pointer,
			schema_versions: { companies: 2, company: 5, screener: 2 },
		}));
		const targetDir = await makeTargetDir();

		const expectedResult =
			"[UnexpectedSchemaVersion] The gold files have a schema version the frontend does not read, Reason: 'The kind 'company' has the schema version 5'";

		const result = await failureOf(
			deliver("dev", fakeFetch(routes), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should deliver the dev files when the company files have schema version 3", async () => {
		const entries = [
			...goodEntries(),
			{ path: "companies/0000789019.json", bytes: goldFile(3) },
		];
		const routes = releaseRoutes(entries, (pointer) => ({
			...pointer,
			schema_versions: { companies: 2, company: 3, screener: 2 },
		}));
		const targetDir = await makeTargetDir();

		const expectedResult = [
			"companies.json",
			"companies/0000320193.json",
			"companies/0000789019.json",
			"screener.json",
		];

		await deliver("dev", fakeFetch(routes), targetDir);
		const result = await listFiles(targetDir);

		expect(result).toEqual(expectedResult);
	});

	it("should deliver the dev files when the screener file has schema version 3", async () => {
		const entries = [
			{ path: "companies.json", bytes: goldFile(2) },
			{ path: "screener.json", bytes: goldFile(3) },
			{ path: "companies/0000320193.json", bytes: goldFile(2) },
		];
		const routes = releaseRoutes(entries, (pointer) => ({
			...pointer,
			schema_versions: { companies: 2, company: 2, screener: 3 },
		}));
		const targetDir = await makeTargetDir();

		const expectedResult = [
			"companies.json",
			"companies/0000320193.json",
			"screener.json",
		];

		await deliver("dev", fakeFetch(routes), targetDir);
		const result = await listFiles(targetDir);

		expect(result).toEqual(expectedResult);
	});

	it("should deliver the dev files when the company and screener files have schema version 4", async () => {
		const entries = [
			{ path: "companies.json", bytes: goldFile(2) },
			{ path: "screener.json", bytes: goldFile(4) },
			{ path: "companies/0000320193.json", bytes: goldFile(4) },
		];
		const routes = releaseRoutes(entries, (pointer) => ({
			...pointer,
			schema_versions: { companies: 2, company: 4, screener: 4 },
		}));
		const targetDir = await makeTargetDir();

		const expectedResult = [
			"companies.json",
			"companies/0000320193.json",
			"screener.json",
		];

		await deliver("dev", fakeFetch(routes), targetDir);
		const result = await listFiles(targetDir);

		expect(result).toEqual(expectedResult);
	});

	it("should deliver the statement layouts when the dev release holds them", async () => {
		const entries = [
			...goodEntries(),
			{ path: "layouts.json", bytes: goldFile(1) },
		];
		const routes = releaseRoutes(entries, (pointer) => ({
			...pointer,
			schema_versions: { companies: 2, company: 2, layouts: 1, screener: 2 },
		}));
		const targetDir = await makeTargetDir();

		const expectedResult = [
			"companies.json",
			"companies/0000320193.json",
			"layouts.json",
			"screener.json",
		];

		await deliver("dev", fakeFetch(routes), targetDir);
		const result = await listFiles(targetDir);

		expect(result).toEqual(expectedResult);
	});

	it("should fail the build when the dev pointer names an unknown version of the layouts", async () => {
		const routes = releaseRoutes(goodEntries(), (pointer) => ({
			...pointer,
			schema_versions: { companies: 2, company: 2, layouts: 2, screener: 2 },
		}));
		const targetDir = await makeTargetDir();

		const expectedResult =
			"[UnexpectedSchemaVersion] The gold files have a schema version the frontend does not read, Reason: 'The kind 'layouts' has the schema version 2'";

		const result = await failureOf(
			deliver("dev", fakeFetch(routes), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should fail the build when the dev pointer names an unknown kind", async () => {
		const routes = releaseRoutes(goodEntries(), (pointer) => ({
			...pointer,
			schema_versions: { companies: 2, company: 2, prices: 1, screener: 2 },
		}));
		const targetDir = await makeTargetDir();

		const expectedResult =
			"[InvalidPointer] The pointer latest.json is not valid, Reason: 'The field 'schema_versions' names the kinds 'companies, company, prices, screener', expected 'companies, company, screener' and optionally 'layouts''";

		const result = await failureOf(
			deliver("dev", fakeFetch(routes), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should fail the build when the dev pointer names the layouts and the archive holds none", async () => {
		const routes = releaseRoutes(goodEntries(), (pointer) => ({
			...pointer,
			schema_versions: { companies: 2, company: 2, layouts: 1, screener: 2 },
		}));
		const targetDir = await makeTargetDir();

		const expectedResult =
			"[InvalidArchive] The archive is not valid, Reason: 'The archive holds no 'layouts.json''";

		const result = await failureOf(
			deliver("dev", fakeFetch(routes), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should fail the build when the dev pointer lacks a required kind", async () => {
		const routes = releaseRoutes(goodEntries(), (pointer) => ({
			...pointer,
			schema_versions: { companies: 2, screener: 2 },
		}));
		const targetDir = await makeTargetDir();

		const expectedResult =
			"[InvalidPointer] The pointer latest.json is not valid, Reason: 'The field 'schema_versions' names the kinds 'companies, screener', expected 'companies, company, screener' and optionally 'layouts''";

		const result = await failureOf(
			deliver("dev", fakeFetch(routes), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should fail the build when a screener file has schema version 5", async () => {
		const entries = [
			{ path: "companies.json", bytes: goldFile(2) },
			{ path: "screener.json", bytes: goldFile(5) },
			{ path: "companies/0000320193.json", bytes: goldFile(2) },
		];
		const targetDir = await makeTargetDir();

		const expectedResult =
			"[UnexpectedSchemaVersion] The gold files have a schema version the frontend does not read, Reason: 'File 'screener.json' has the schema version 5'";

		const result = await failureOf(
			deliver("dev", fakeFetch(releaseRoutes(entries)), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should fail the build when a dev file has an unknown schema version", async () => {
		const entries = [
			...goodEntries(),
			{ path: "companies/0000789019.json", bytes: goldFile(5) },
		];
		const targetDir = await makeTargetDir();

		const expectedResult =
			"[UnexpectedSchemaVersion] The gold files have a schema version the frontend does not read, Reason: 'File 'companies/0000789019.json' has the schema version 5'";

		const result = await failureOf(
			deliver("dev", fakeFetch(releaseRoutes(entries)), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should fail the build when the dev archive does not match the SHA-256 of the pointer", async () => {
		const wrongDigest = "0".repeat(64);
		const archive = tarGz(goodEntries());
		const routes = {
			[POINTER_URL]: { ...pointerFor(archive, 3), sha256: wrongDigest },
			[ARCHIVE_URL]: archive,
		};
		const targetDir = await makeTargetDir();

		const expectedResult = `[UnexpectedArchiveDigest] The archive does not match the pointer, Reason: 'Expected SHA-256 ${wrongDigest}, got ${sha256(archive)}'`;

		const result = await failureOf(
			deliver("dev", fakeFetch(routes), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should fail the build when the dev archive holds a path the site does not serve", async () => {
		const entries = [
			...goodEntries(),
			{ path: "../index.html", bytes: goldFile(2) },
		];
		const targetDir = await makeTargetDir();

		const expectedResult =
			"[InvalidArchive] The archive is not valid, Reason: 'Entry '../index.html' is not a path the site serves'";

		const result = await failureOf(
			deliver("dev", fakeFetch(releaseRoutes(entries)), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should fail the build when the dev archive is not gzip", async () => {
		const notGzip = Buffer.from("not an archive");
		const routes = {
			[POINTER_URL]: pointerFor(notGzip, 3),
			[ARCHIVE_URL]: notGzip,
		};
		const targetDir = await makeTargetDir();

		const expectedResult =
			"[InvalidArchive] The archive is not valid, Reason: 'incorrect header check'";

		const result = await failureOf(
			deliver("dev", fakeFetch(routes), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should fail the build when the dev pointer names more files than the archive holds", async () => {
		const routes = releaseRoutes(goodEntries(), (pointer) => ({
			...pointer,
			files: 4,
		}));
		const targetDir = await makeTargetDir();

		const expectedResult =
			"[InvalidArchive] The archive is not valid, Reason: 'The archive holds 3 files, the pointer names 4'";

		const result = await failureOf(
			deliver("dev", fakeFetch(routes), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should fail the build when the dev pointer names more files than Pages accepts", async () => {
		const routes = releaseRoutes(goodEntries(), (pointer) => ({
			...pointer,
			files: 20_001,
		}));
		const targetDir = await makeTargetDir();

		const expectedResult =
			"[ExcessiveFileCount] The deployment holds more files than Cloudflare Pages accepts, Reason: 'The release holds 20001 files, the limit is 20000'";

		const result = await failureOf(
			deliver("dev", fakeFetch(routes), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should fail the build when the dev pointer lacks the SHA-256", async () => {
		const routes = releaseRoutes(goodEntries(), (pointer) => ({
			...pointer,
			sha256: null,
		}));
		const targetDir = await makeTargetDir();

		const expectedResult =
			"[InvalidPointer] The pointer latest.json is not valid, Reason: 'The field 'sha256' is missing or malformed'";

		const result = await failureOf(
			deliver("dev", fakeFetch(routes), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should leave no partial folder when the dev archive fails a check", async () => {
		const entries = [
			...goodEntries(),
			{ path: "companies/0000789019.json", bytes: goldFile(5) },
		];
		const targetDir = await makeTargetDir();

		const expectedResult = [];

		await failureOf(
			deliver("dev", fakeFetch(releaseRoutes(entries)), targetDir),
		);
		const result = await readdir(dirname(targetDir));

		expect(result).toEqual(expectedResult);
	});

	it("should copy the fixtures when a preview build cannot download the archive", async () => {
		const routes = releaseRoutes(goodEntries());
		delete routes[ARCHIVE_URL];
		const targetDir = await makeTargetDir();

		const expectedResult = FIXTURE_PATHS;

		await deliver("feat/gold-files-in-build", fakeFetch(routes), targetDir);
		const result = await listFiles(targetDir);

		expect(result).toEqual(expectedResult);
	});

	it("should unpack the archive when a preview build downloads a good archive", async () => {
		const fetch = fakeFetch(releaseRoutes(goodEntries()));
		const targetDir = await makeTargetDir();

		const expectedResult = { source: "bucket", files: 3 };

		const result = await deliver("feat/gold-files-in-build", fetch, targetDir);

		expect(result).toEqual(expectedResult);
	});

	it("should fail the build when the main build cannot download the archive", async () => {
		const routes = releaseRoutes(goodEntries());
		delete routes[ARCHIVE_URL];
		const targetDir = await makeTargetDir();

		const expectedResult = `[FailedDownload] Failed to download '${ARCHIVE_URL}', Reason: 'HTTP status 404'`;

		const result = await failureOf(
			deliver("main", fakeFetch(routes), targetDir),
		);

		expect(result).toBe(expectedResult);
	});

	it("should copy the fixtures without a download when no branch is set", async () => {
		const targetDir = await makeTargetDir();

		const expectedResult = { source: "fixtures", files: 9 };

		const result = await deliver(undefined, unreachableFetch, targetDir);

		expect(result).toEqual(expectedResult);
	});
});
