import { goldCompanyFiles } from "./gold-company-files";

interface FileJson {
	company: Record<string, unknown>;
	financials: Record<
		"annual" | "quarterly",
		{
			lines: Record<string, (number | null)[]>;
			metrics: Record<string, (number | null)[]>;
		}
	>;
}

/** The annual report that the made-up file names as the proof. */
const PROOF = "0000320193-26-000026";

/**
 * A made-up company file whose latest annual report does not report
 * `concepts`, such as the cash of a company whose cash is all restricted. It
 * takes its periods and amounts from the gold file of Apple, without the lines
 * of `concepts`.
 */
export function notReportedCompanyFile(concepts: readonly string[]) {
	const file = structuredClone(goldCompanyFiles.AAPL) as FileJson;
	for (const { lines } of Object.values(file.financials)) {
		for (const concept of concepts) delete lines[concept];
	}
	return {
		...file,
		not_reported: concepts.map((concept) => ({
			concept,
			accession_number: PROOF,
		})),
	};
}
