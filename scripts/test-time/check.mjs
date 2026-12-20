// Unit-test time gate: lists every unit test that takes LIST_MS or longer,
// and fails when one takes FAIL_MS or longer. A unit test tests logic in
// memory and runs in milliseconds (TESTING.md §3). The limits only go down.
//
// Usage: node scripts/test-time/check.mjs <Vitest JSON report>

import { readFileSync } from "node:fs";

import { FAIL_MS, LIST_MS, failingTests, findSlowTests } from "./slowTests.mjs";

const reportPath = process.argv[2];
let report;
try {
	report = JSON.parse(readFileSync(reportPath, "utf8"));
} catch (error) {
	console.error(
		`Unit-test time gate could not read the report ${reportPath}. Run \`npm run test:ci\` first. Cause: ${error.code ?? error.message}.`,
	);
	process.exit(1);
}

const slow = findSlowTests(report, process.cwd());
const failing = failingTests(slow);

for (const test of slow) {
	const level = test.ms >= FAIL_MS ? "error" : "warning";
	console.log(
		`::${level} file=${test.file},title=Slow unit test (${test.ms} ms)::${test.name}`,
	);
}

if (failing.length > 0) {
	console.error(
		`Unit-test time gate failed: ${failing.length} test(s) took ${FAIL_MS} ms or longer. Make each one test logic in memory, or move it to a story play test.`,
	);
	process.exit(1);
}
console.log(
	`Unit-test time gate passed: no test took ${FAIL_MS} ms. ${slow.length} test(s) took ${LIST_MS} ms or longer.`,
);
