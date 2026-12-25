// The step of `npm run build` after `vite build` that writes the list of companies in shards,
// `dist/data/listings/<n>.json`, for the function of the company pages.
//
// The step logs the number of files. It exits with 1 on a failure, so the build fails and Pages
// keeps the last good deployment.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import { shardPath } from "../../src/lib/head/server/listingShard.ts";
import { buildListingShards } from "./listingShards.mjs";
import { log } from "./log.mjs";

const SOURCE = "dist/data/companies.json";
const TARGET_DIR = `dist${dirname(shardPath(0))}`;

try {
	const shards = buildListingShards(JSON.parse(await readFile(SOURCE, "utf8")));
	await mkdir(TARGET_DIR, { recursive: true });
	await Promise.all(
		shards.map((shard, index) =>
			writeFile(`dist${shardPath(index)}`, JSON.stringify(shard)),
		),
	);
	log(
		"info",
		"listing_shards_written",
		"Wrote the list of companies in shards",
		{
			target: TARGET_DIR,
			files: shards.length,
		},
	);
} catch (error) {
	log(
		"error",
		"listing_shards_failed",
		"Failed to write the list of companies in shards",
		{ error: error instanceof Error ? error.message : `${error}` },
	);
	process.exitCode = 1;
}
