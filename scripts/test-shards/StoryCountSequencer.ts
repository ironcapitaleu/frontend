import { readFile } from "node:fs/promises";
import path from "node:path";

import { BaseSequencer, type TestSpecification } from "vitest/node";

import { balanceShards, storyCount } from "./balanceShards";

/**
 * A Vitest sequencer that splits the files of `--shard` by their number of
 * stories, so each story shard of CI runs about the same number of stories.
 * Vitest on its own splits by file count, so one large story file can make a
 * shard far slower than the others.
 */
export class StoryCountSequencer extends BaseSequencer {
	override async shard(
		files: TestSpecification[],
	): Promise<TestSpecification[]> {
		const { root, shard } = this.ctx.config;
		if (!shard) return files;
		const weighted = await Promise.all(
			files.map(async (spec) => ({
				path: path.relative(root, spec.moduleId),
				weight: storyCount(await readFile(spec.moduleId, "utf8")),
			})),
		);
		const chosen = balanceShards(weighted, shard.count)[shard.index - 1];
		return chosen.map((index) => files[index]);
	}
}
