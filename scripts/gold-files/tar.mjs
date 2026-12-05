import { InvalidArchive } from "./errors.mjs";

const BLOCK_SIZE = 512;

/** The largest file the reader takes. The company file of Apple has 63 KB. */
export const MAX_ENTRY_BYTES = 16 * 1024 * 1024;

/**
 * Reads the regular files of an uncompressed tar stream, one entry at a time.
 *
 * Reads the ustar format and the GNU format, with GNU long names. Skips
 * directories. Holds one entry in memory at a time, so an archive of any size
 * fits.
 *
 * @param {AsyncIterable<Buffer>} source The bytes of the tar stream.
 * @returns {AsyncGenerator<{ path: string, bytes: Buffer }>} Each regular file.
 * @throws {InvalidArchive} If a header has a wrong checksum, an entry has
 *   another type, an entry is larger than {@link MAX_ENTRY_BYTES}, or the
 *   stream ends inside an entry.
 */
export async function* readTarEntries(source) {
	const reader = new BlockReader(source);
	let longName = null;
	while (true) {
		const header = await reader.take(BLOCK_SIZE);
		if (header.every((byte) => byte === 0)) {
			return;
		}
		checkHeaderChecksum(header);
		const size = readOctal(header, 124, 12);
		if (size > MAX_ENTRY_BYTES) {
			throw new InvalidArchive(
				`An entry has ${size} bytes, the limit is ${MAX_ENTRY_BYTES}`,
			);
		}
		const type = String.fromCharCode(header[156]);
		const body = await reader.take(size);
		await reader.take((BLOCK_SIZE - (size % BLOCK_SIZE)) % BLOCK_SIZE);
		if (type === "L") {
			longName = readString(body, 0, body.length);
			continue;
		}
		const path = longName ?? readPath(header);
		longName = null;
		if (type === "5") {
			continue;
		}
		if (type !== "0" && type !== "\0") {
			throw new InvalidArchive(`Entry '${path}' has the tar type '${type}'`);
		}
		yield { path, bytes: body };
	}
}

/** Hands out the bytes of an async stream in exact amounts. */
class BlockReader {
	/** @param {AsyncIterable<Buffer>} source */
	constructor(source) {
		this.iterator = source[Symbol.asyncIterator]();
		this.buffered = Buffer.alloc(0);
	}

	/**
	 * @param {number} count
	 * @returns {Promise<Buffer>}
	 */
	async take(count) {
		while (this.buffered.length < count) {
			const next = await this.iterator.next();
			if (next.done) {
				throw new InvalidArchive("The archive ends inside an entry");
			}
			this.buffered = Buffer.concat([this.buffered, next.value]);
		}
		const taken = this.buffered.subarray(0, count);
		this.buffered = this.buffered.subarray(count);
		return taken;
	}
}

function checkHeaderChecksum(header) {
	const stored = readOctal(header, 148, 8);
	let sum = 0;
	for (let index = 0; index < BLOCK_SIZE; index += 1) {
		// The checksum counts its own eight bytes as spaces.
		sum += index >= 148 && index < 156 ? 0x20 : header[index];
	}
	if (sum !== stored) {
		throw new InvalidArchive(
			`A header has the checksum ${stored}, its bytes sum to ${sum}`,
		);
	}
}

function readPath(header) {
	const name = readString(header, 0, 100);
	// Only a POSIX ustar header holds a path prefix. A GNU header uses these
	// bytes for other fields.
	const isPosix = header.subarray(257, 263).toString("latin1") === "ustar\0";
	const prefix = isPosix ? readString(header, 345, 155) : "";
	return prefix === "" ? name : `${prefix}/${name}`;
}

function readString(buffer, offset, length) {
	const field = buffer.subarray(offset, offset + length);
	const end = field.indexOf(0);
	return field.subarray(0, end === -1 ? field.length : end).toString("utf8");
}

function readOctal(header, offset, length) {
	const text = readString(header, offset, length).trim();
	if (!/^[0-7]+$/.test(text)) {
		throw new InvalidArchive(`A header holds '${text}' as an octal number`);
	}
	return Number.parseInt(text, 8);
}
