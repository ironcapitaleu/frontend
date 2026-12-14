import * as React from "react";

import type { CompanyFile } from "../../../lib/company/companyFile";
import { latestYear } from "./capitalStructureCards";

/**
 * Holds the fiscal year that Capital structure reads, as an index into the
 * annual periods of `file`. It starts on the latest fiscal year, and a new
 * file starts again on its own latest year.
 */
export function useChosenYear(
	file: CompanyFile,
): readonly [number, (year: number) => void] {
	const [year, setYear] = React.useState(() => latestYear(file));
	const [yearFor, setYearFor] = React.useState(file);
	if (yearFor !== file) {
		setYearFor(file);
		setYear(latestYear(file));
	}
	return [year, setYear];
}
