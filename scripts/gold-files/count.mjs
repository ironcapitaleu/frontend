// The last step of `npm run build`: counts the files of `dist/`, the folder
// that Cloudflare Pages deploys. It logs the count, and exits with 1 above the
// file limit of Pages, so the build fails before Pages rejects the upload. It
// also exits with 1 if the HTML file of an address is missing.

import {
	checkPageFiles,
	checkPagesFileLimit,
	countFiles,
} from "./fileCount.mjs";
import { log } from "./log.mjs";

const OUTPUT_DIR = "dist";

try {
	const files = await countFiles(OUTPUT_DIR);
	log("info", "build_output_counted", "Counted the files of the build output", {
		output: OUTPUT_DIR,
		files,
	});
	checkPagesFileLimit(files);
	await checkPageFiles(OUTPUT_DIR);
} catch (error) {
	log(
		"error",
		"build_output_rejected",
		"The build output cannot deploy to Pages",
		{
			error: error instanceof Error ? error.message : `${error}`,
		},
	);
	process.exitCode = 1;
}
