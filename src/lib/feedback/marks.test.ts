import { afterEach, describe, expect, it } from "vitest";

import { cssSelector, markLabel, markTarget, readMark } from "./marks";
import { MAX_MARK_TEXT_LENGTH } from "./report";

const TABLE = `
	<section>
		<h2>2.1 Income Statement</h2>
		<table>
			<thead>
				<tr><th>USD billions</th><th><div>FY2024</div><div>Sep 2024</div></th><th><div>FY2025</div><div>Sep 2025</div></th></tr>
			</thead>
			<tbody>
				<tr><td>Total revenue</td><td>$391.0B</td><td>$416.2B</td></tr>
				<tr><td><input type="checkbox" /></td><td>Cost of revenue</td><td><span>221.0</span></td></tr>
				<tr><td>+$12.0B</td><th scope="row">Gross profit</th><td>195.2</td></tr>
			</tbody>
		</table>
		<p id="note">A <b>bold</b> note</p>
	</section>
`;

function render(html: string): void {
	document.body.innerHTML = html;
}

function find(selector: string): Element {
	const element = document.querySelector(selector);
	if (element === null) {
		throw new Error(`No element matches ${selector}`);
	}
	return element;
}

afterEach(() => {
	document.body.innerHTML = "";
});

describe("markTarget", () => {
	it("should mark the whole cell when the click lands on text inside a cell", () => {
		render(TABLE);
		const span = find("span");

		const expectedResult = span.parentElement;

		const result = markTarget(span);

		expect(result).toBe(expectedResult);
	});

	it("should mark the clicked element when it sits outside a table", () => {
		render(TABLE);
		const bold = find("b");

		const expectedResult = bold;

		const result = markTarget(bold);

		expect(result).toBe(expectedResult);
	});
});

describe("markLabel", () => {
	it("should name the row and the first text of the column header when a cell is marked", () => {
		render(TABLE);

		const expectedResult = "Total revenue, FY2025";

		const result = markLabel(find("tbody tr:nth-of-type(1) td:nth-of-type(3)"));

		expect(result).toBe(expectedResult);
	});

	it("should name the row header when the row has one", () => {
		render(TABLE);

		const expectedResult = "Gross profit, FY2025";

		const result = markLabel(find("tbody tr:nth-of-type(3) td:nth-of-type(2)"));

		expect(result).toBe(expectedResult);
	});

	it("should name no value as the row when the visitor marks the row name itself", () => {
		render(TABLE);

		const expectedResult = "USD billions";

		const result = markLabel(find("tbody tr:nth-of-type(1) td:nth-of-type(1)"));

		expect(result).toBe(expectedResult);
	});

	it("should skip a row cell without letters when it looks for the row name", () => {
		render(TABLE);

		const expectedResult = "Cost of revenue, FY2025";

		const result = markLabel(find("tbody tr:nth-of-type(2) td:nth-of-type(3)"));

		expect(result).toBe(expectedResult);
	});

	it("should name the nearest section heading when the element is not a cell", () => {
		render(TABLE);

		const expectedResult = "2.1 Income Statement";

		const result = markLabel(find("b"));

		expect(result).toBe(expectedResult);
	});

	it("should skip a heading that comes after the element", () => {
		render(
			"<main><section><p><b>Bar</b></p></section><section><h2>Later card</h2></section></main>",
		);

		const expectedResult = "";

		const result = markLabel(find("b"));

		expect(result).toBe(expectedResult);
	});

	it("should name nothing when no heading sits above the element", () => {
		render("<p><b>Alone</b></p>");

		const expectedResult = "";

		const result = markLabel(find("b"));

		expect(result).toBe(expectedResult);
	});
});

describe("cssSelector", () => {
	it("should find the element again when the path starts at body", () => {
		render(TABLE);
		const cell = find("tbody tr:nth-of-type(2) td:nth-of-type(3)");

		const expectedResult = cell;

		const result = document.querySelector(cssSelector(cell));

		expect(result).toBe(expectedResult);
	});

	it("should start at the nearest ancestor with an ID when one exists", () => {
		render(TABLE);

		const expectedResult = "#note > b";

		const result = cssSelector(find("b"));

		expect(result).toBe(expectedResult);
	});

	it("should keep the last steps when the path is longer than the limit", () => {
		render(`${"<div>".repeat(200)}<b>Deep</b>${"</div>".repeat(200)}`);

		const expectedResult = true;

		const result = cssSelector(find("b")).length <= MAX_MARK_TEXT_LENGTH;

		expect(result).toBe(expectedResult);
	});
});

describe("readMark", () => {
	it("should cut a long value to the limit with an ellipsis", () => {
		render(`<p>${"9".repeat(MAX_MARK_TEXT_LENGTH + 20)}</p>`);

		const expectedResult = `${"9".repeat(MAX_MARK_TEXT_LENGTH - 1)}…`;

		const result = readMark(find("p"), "m1").value;

		expect(result).toBe(expectedResult);
	});

	it("should read the path of the page when a mark is made", () => {
		render(TABLE);

		const expectedResult = window.location.pathname;

		const result = readMark(find("b"), "m1").page;

		expect(result).toBe(expectedResult);
	});
});
