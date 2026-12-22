import { afterEach, describe, expect, it } from "vitest";

import {
	areaOfWholeValues,
	areaValue,
	cssSelector,
	currentPage,
	dragArea,
	markLabel,
	markName,
	markPlace,
	markSeen,
	markTarget,
	givenName,
	markTitle,
	pageName,
	markValue,
	readAreaMark,
	readMark,
} from "./marks";
import { MAX_MARK_TEXT_LENGTH } from "./report";

const SEEN = "dark theme, 1280 × 800 window, 2026-12-21T22:45:00.000Z";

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
				<tr><td>Note</td><th scope="row">Gross profit</th><td>195.2</td></tr>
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

		const result = readMark(find("p"), "m1", SEEN).value;

		expect(result).toBe(expectedResult);
	});

	it("should read the path of the page when a mark is made", () => {
		render(TABLE);

		const expectedResult = window.location.pathname;

		const result = readMark(find("b"), "m1", SEEN).page;

		expect(result).toBe(expectedResult);
	});
});

const CHART = `
	<h2>2.1 Revenue</h2>
	<table><tbody><tr><td>
		<svg><g data-feedback-value="$416.2B" data-feedback-label="Revenue, FY2025"><rect></rect></g></svg>
	</td></tr></tbody></table>
`;

describe("markName", () => {
	it("should give the attributes that a mark reads when a chart names a value", () => {
		const expectedResult = {
			"data-feedback-value": "$416.2B",
			"data-feedback-label": "Revenue, FY2025",
		};

		const result = markName("$416.2B", "Revenue, FY2025");

		expect(result).toEqual(expectedResult);
	});
});

describe("marks on a named value", () => {
	it("should mark the named value and not its cell when the click lands inside it", () => {
		render(CHART);
		const expectedResult = find("g");

		const result = markTarget(find("rect"));

		expect(result).toBe(expectedResult);
	});

	it("should hold no value when the element holds a heading and a table", () => {
		render(TABLE);
		const expectedResult = "";

		const result = markValue(find("section"));

		expect(result).toBe(expectedResult);
	});

	it("should hold no value when the element is a chart", () => {
		render(`<svg><text>FY24</text><text>FY25</text></svg>`);
		const expectedResult = "";

		const result = markValue(find("svg"));

		expect(result).toBe(expectedResult);
	});

	it("should hold the text of a header cell when it holds a hidden icon", () => {
		render(
			`<table><tr><th><button>FY2025<svg aria-hidden="true"></svg></button></th></tr></table>`,
		);
		const expectedResult = "FY2025";

		const result = markValue(find("th"));

		expect(result).toBe(expectedResult);
	});

	it("should hold the text of a paragraph when it holds no part of the page", () => {
		render(TABLE);
		const expectedResult = "A bold note";

		const result = markValue(find("#note"));

		expect(result).toBe(expectedResult);
	});

	it("should hold the named value when the element has no text", () => {
		render(CHART);
		const expectedResult = "$416.2B";

		const result = markValue(find("g"));

		expect(result).toBe(expectedResult);
	});

	it("should take the named label over the heading when the value names its place", () => {
		render(CHART);
		const expectedResult = "Revenue, FY2025";

		const result = markLabel(find("g"));

		expect(result).toBe(expectedResult);
	});
});

function placed(element: Element, area: DOMRectInit): void {
	element.getBoundingClientRect = () => DOMRect.fromRect(area);
}

const ROW = `
	<h2>2.1 Revenue</h2>
	<table><tbody><tr><td>$391.0B</td><td>$416.2B</td><td>$430.1B</td></tr></tbody></table>
`;

function placeRow(): void {
	render(ROW);
	placed(find("table"), { x: 0, y: 0, width: 300, height: 20 });
	for (const [index, cell] of [...document.querySelectorAll("td")].entries()) {
		placed(cell, { x: index * 100, y: 0, width: 100, height: 20 });
	}
}

describe("dragArea", () => {
	it("should give the area between the corners when the drag goes up and left", () => {
		const expectedResult = { left: 10, top: 20, right: 50, bottom: 80 };

		const result = dragArea({ x: 50, y: 80 }, { x: 10, y: 20 });

		expect(result).toEqual(expectedResult);
	});
});

describe("areaValue", () => {
	it("should list the cells whose middle lies inside the area when the area covers part of a row", () => {
		placeRow();
		const expectedResult = "$391.0B, $416.2B";

		const result = areaValue(find("table"), {
			left: 0,
			top: 0,
			right: 160,
			bottom: 20,
		});

		expect(result).toBe(expectedResult);
	});

	it("should hold the text of the element when the area holds no value", () => {
		render("<p>A note</p>");
		placed(find("p"), { x: 0, y: 0, width: 100, height: 20 });
		const expectedResult = "A note";

		const result = areaValue(find("p"), {
			left: 0,
			top: 0,
			right: 50,
			bottom: 20,
		});

		expect(result).toBe(expectedResult);
	});
});

describe("readAreaMark", () => {
	it("should list each value that the grown area holds when the area grows over another value", () => {
		render(ROW);
		placed(find("table"), { x: 0, y: 0, width: 300, height: 100 });
		const [tall, short, otherTall] = document.querySelectorAll("td");
		placed(tall, { x: 0, y: 0, width: 100, height: 100 });
		placed(short, { x: 100, y: 80, width: 100, height: 20 });
		placed(otherTall, { x: 200, y: 0, width: 100, height: 100 });
		const expectedResult = "$391.0B, $416.2B, $430.1B";

		const result = readAreaMark(
			find("table"),
			{ left: 40, top: 10, right: 260, bottom: 60 },
			"mark-1",
			SEEN,
		).value;

		expect(result).toBe(expectedResult);
	});

	it("should read the same values again from the saved area when the area grew over another value", () => {
		render(ROW);
		placed(find("table"), { x: 0, y: 0, width: 300, height: 100 });
		const [short, tall] = document.querySelectorAll("td");
		placed(short, { x: 0, y: 80, width: 100, height: 20 });
		placed(tall, { x: 100, y: 0, width: 100, height: 100 });
		const mark = readAreaMark(
			find("table"),
			{ left: 0, top: 10, right: 200, bottom: 60 },
			"mark-1",
			SEEN,
		);
		const expectedResult = mark.value;

		const result = areaValue(find("table"), markPlace(mark, find("table")));

		expect(result).toBe(expectedResult);
	});

	it("should name the card of the values when the drag holds the title of the card", () => {
		render(`<h2>2.1 Assets</h2><section>${ROW}</section>`);
		placed(find("section"), { x: 0, y: -40, width: 300, height: 60 });
		for (const [index, cell] of [
			...document.querySelectorAll("td"),
		].entries()) {
			placed(cell, { x: index * 100, y: 0, width: 100, height: 20 });
		}
		const expectedResult = "2.1 Revenue";

		const result = readAreaMark(
			find("section"),
			{ left: 0, top: -40, right: 200, bottom: 20 },
			"mark-1",
			SEEN,
		).label;

		expect(result).toBe(expectedResult);
	});

	it("should keep the dragged area from the corner of its element when it reaches past the values", () => {
		placeRow();
		const expectedResult = { left: 90, top: 0, right: 220, bottom: 20 };

		const result = readAreaMark(
			find("table"),
			{ left: 90, top: 0, right: 220, bottom: 20 },
			"mark-1",
			SEEN,
		).area;

		expect(result).toEqual(expectedResult);
	});
});

describe("markPlace", () => {
	it("should move the area with its element when the page scrolls", () => {
		placeRow();
		const mark = readAreaMark(
			find("table"),
			{ left: 90, top: 0, right: 220, bottom: 20 },
			"mark-1",
			SEEN,
		);
		placed(find("table"), { x: 0, y: -100, width: 300, height: 20 });
		const expectedResult = { left: 90, top: -100, right: 220, bottom: -80 };

		const result = markPlace(mark, find("table"));

		expect(result).toEqual(expectedResult);
	});
});

describe("areaOfWholeValues", () => {
	it("should wrap the whole cells when the drag cuts through them", () => {
		placeRow();
		const expectedResult = { left: 0, top: 0, right: 200, bottom: 20 };

		const result = areaOfWholeValues(find("table"), {
			left: 30,
			top: 5,
			right: 160,
			bottom: 15,
		});

		expect(result).toEqual(expectedResult);
	});

	it("should keep the drag when it reaches past the values inside it", () => {
		placeRow();
		const area = { left: 0, top: -40, right: 220, bottom: 60 };
		const expectedResult = area;

		const result = areaOfWholeValues(find("table"), area);

		expect(result).toEqual(expectedResult);
	});

	it("should keep the drag when the area holds no value", () => {
		render("<p>A note</p>");
		placed(find("p"), { x: 0, y: 0, width: 100, height: 20 });
		const area = { left: 0, top: 0, right: 50, bottom: 20 };
		const expectedResult = area;

		const result = areaOfWholeValues(find("p"), area);

		expect(result).toEqual(expectedResult);
	});
});

describe("currentPage", () => {
	afterEach(() => {
		window.history.replaceState(null, "", "/");
	});

	it("should keep the query when the address has one", () => {
		window.history.replaceState(null, "", "/companies/AAPL?view=quarterly");

		const expectedResult = "/companies/AAPL?view=quarterly";

		const result = currentPage();

		expect(result).toBe(expectedResult);
	});
});

describe("markSeen", () => {
	it("should name the theme, the window and the time when it describes a mark", () => {
		const expectedResult =
			"dark theme, 1280 × 800 window, 2026-12-21T22:45:00.000Z";

		const result = markSeen(
			"dark",
			1280,
			800,
			new Date("2026-12-21T22:45:00.000Z"),
		);

		expect(result).toBe(expectedResult);
	});
});

describe("currentPage without secrets", () => {
	afterEach(() => {
		window.history.replaceState(null, "", "/");
	});

	it("should drop the token when the page is a sign-in link", () => {
		window.history.replaceState(
			null,
			"",
			"/auth/confirm?token_hash=abc&type=email",
		);

		const expectedResult = "/auth/confirm?type=email";

		const result = currentPage();

		expect(result).toBe(expectedResult);
	});
});

describe("markTitle", () => {
	const mark = { name: "", label: "Revenue, FY2025", value: "416.2" };

	it("should name the place and the value when the visitor gave no name", () => {
		const expectedResult = "Revenue, FY2025 · 416.2";

		const result = markTitle(mark, 1);

		expect(result).toBe(expectedResult);
	});

	it("should return the name of the visitor when there is one", () => {
		const expectedResult = "Top line";

		const result = markTitle({ ...mark, name: "Top line" }, 1);

		expect(result).toBe(expectedResult);
	});

	it("should leave out the value when it is a long text", () => {
		const expectedResult = "Revenue, FY2025";

		const result = markTitle({ ...mark, value: "x".repeat(41) }, 1);

		expect(result).toBe(expectedResult);
	});

	it("should return the number of the mark when the page names nothing", () => {
		const expectedResult = "Mark 3";

		const result = markTitle({ name: "", label: "", value: "" }, 3);

		expect(result).toBe(expectedResult);
	});
});

describe("givenName", () => {
	const mark = { label: "Revenue, FY24", value: "3.6B" };

	it("should be empty when the visitor left the title of the mark", () => {
		const expectedResult = "";

		const result = givenName("Revenue, FY24 · 3.6B", mark, 1);

		expect(result).toBe(expectedResult);
	});

	it("should drop the spaces around the name when the visitor typed one", () => {
		const expectedResult = "Too low";

		const result = givenName(" Too low ", mark, 1);

		expect(result).toBe(expectedResult);
	});
});

describe("pageName", () => {
	it("should name the ticker when the page is a tab of a company", () => {
		const expectedResult = "SNOW";

		const result = pageName("/companies/snow/financials?period=annual");

		expect(result).toBe(expectedResult);
	});

	it("should write the address as words when the page is another page", () => {
		const expectedResult = "Side by side";

		const result = pageName("/side-by-side?symbols=AAPL,MSFT#cash");

		expect(result).toBe(expectedResult);
	});

	it("should say Home when the page is the first page of the site", () => {
		const expectedResult = "Home";

		const result = pageName("/");

		expect(result).toBe(expectedResult);
	});
});
