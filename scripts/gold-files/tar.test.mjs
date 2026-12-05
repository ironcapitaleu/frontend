import { gunzipSync } from "node:zlib";

import { describe, expect, it } from "vitest";

import { readTarEntries } from "./tar.mjs";
import { tarGz } from "./testing.mjs";

async function readAll(tar, chunkSize = tar.length) {
	async function* chunks() {
		for (let offset = 0; offset < tar.length; offset += chunkSize) {
			yield tar.subarray(offset, offset + chunkSize);
		}
	}
	const entries = [];
	for await (const { path, bytes } of readTarEntries(chunks())) {
		entries.push({ path, text: bytes.toString("utf8") });
	}
	return entries;
}

function gnuLongNameTar(path, text) {
	// GNU tar writes a path over 100 bytes as an entry of type `L` named
	// `././@LongLink`, whose body is the path. The next entry holds the file.
	const header = (name, size, type) => {
		const block = Buffer.alloc(512);
		block.write(name, 0, "utf8");
		block.write("0000644\0", 100, "latin1");
		block.write(`${size.toString(8).padStart(11, "0")}\0`, 124, "latin1");
		block.write("        ", 148, "latin1");
		block.write(type, 156, "latin1");
		block.write("ustar  \0", 257, "latin1");
		const sum = block.reduce((total, byte) => total + byte, 0);
		block.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148, "latin1");
		return block;
	};
	const pad = (size) => Buffer.alloc((512 - (size % 512)) % 512);
	const name = Buffer.from(`${path}\0`);
	const body = Buffer.from(text);
	return Buffer.concat([
		header("././@LongLink", name.length, "L"),
		name,
		pad(name.length),
		header(path.slice(0, 100), body.length, "0"),
		body,
		pad(body.length),
		Buffer.alloc(1024),
	]);
}

describe("readTarEntries", () => {
	it("should yield each file with its bytes when the stream comes in small chunks", async () => {
		const tar = gunzipSync(
			tarGz([
				{ path: "companies.json", bytes: Buffer.from("a".repeat(700)) },
				{ path: "screener.json", bytes: Buffer.from("{}") },
			]),
		);

		const expectedResult = [
			{ path: "companies.json", text: "a".repeat(700) },
			{ path: "screener.json", text: "{}" },
		];

		const result = await readAll(tar, 100);

		expect(result).toEqual(expectedResult);
	});

	it("should take the path of a GNU long name entry when a path has more than 100 bytes", async () => {
		const longPath = `companies/${"x".repeat(120)}.json`;
		const tar = gnuLongNameTar(longPath, "{}");

		const expectedResult = [{ path: longPath, text: "{}" }];

		const result = await readAll(tar);

		expect(result).toEqual(expectedResult);
	});

	it("should fail when a header has a wrong checksum", async () => {
		const tar = gunzipSync(
			tarGz([{ path: "a.json", bytes: Buffer.from("{}") }]),
		);
		tar[0] = "b".charCodeAt(0);

		const expectedResult =
			"[InvalidArchive] The archive is not valid, Reason: 'A header has the checksum N, its bytes sum to N'";

		const result = await readAll(tar).catch((error) =>
			error.message.replace(/\d+/g, "N"),
		);

		expect(result).toBe(expectedResult);
	});

	it("should fail when the stream ends inside an entry", async () => {
		const tar = gunzipSync(
			tarGz([{ path: "a.json", bytes: Buffer.from("a".repeat(600)) }]),
		).subarray(0, 700);

		const expectedResult =
			"[InvalidArchive] The archive is not valid, Reason: 'The archive ends inside an entry'";

		const result = await readAll(tar).catch((error) => error.message);

		expect(result).toBe(expectedResult);
	});

	it("should fail when an entry is a symbolic link", async () => {
		const tar = gunzipSync(tarGz([{ path: "a.json", bytes: Buffer.alloc(0) }]));
		tar.write("2", 156, "latin1");
		tar.write("        ", 148, "latin1");
		const sum = tar.subarray(0, 512).reduce((total, byte) => total + byte, 0);
		tar.write(`${sum.toString(8).padStart(6, "0")}\0 `, 148, "latin1");

		const expectedResult =
			"[InvalidArchive] The archive is not valid, Reason: 'Entry 'a.json' has the tar type '2''";

		const result = await readAll(tar).catch((error) => error.message);

		expect(result).toBe(expectedResult);
	});
});
