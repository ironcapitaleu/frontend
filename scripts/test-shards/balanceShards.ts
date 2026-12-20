// Pure rules that split test files into CI shards of about the same weight.

/** A test file and the weight that stands for its run time. */
export interface WeightedFile {
	/** The path of the file. Ties of weight go by path, so each run splits the same way. */
	readonly path: string;
	/** The stand-in for the run time, here the story count. 0 counts as 1. */
	readonly weight: number;
}

/**
 * Splits `files` into `count` shards of about the same total weight, and
 * returns the indexes of the files in each shard. The heaviest file goes
 * first, each to the shard with the least weight so far. A file of weight 0
 * counts as weight 1, so files without stories still spread.
 */
export function balanceShards(
	files: readonly WeightedFile[],
	count: number,
): number[][] {
	const shards = Array.from({ length: count }, () => ({
		weight: 0,
		files: [] as number[],
	}));
	const order = files
		.map((file, index) => ({
			...file,
			index,
			weight: Math.max(file.weight, 1),
		}))
		.sort(
			(a, b) =>
				b.weight - a.weight || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0),
		);
	for (const file of order) {
		const lightest = shards.reduce((least, shard) =>
			shard.weight < least.weight ? shard : least,
		);
		lightest.weight += file.weight;
		lightest.files.push(file.index);
	}
	return shards.map((shard) => shard.files);
}

/**
 * The number of stories in the source of a story file: each top-level
 * `export const`. The default export of the meta does not count.
 */
export function storyCount(source: string): number {
	return source.match(/^export const \w+/gm)?.length ?? 0;
}
