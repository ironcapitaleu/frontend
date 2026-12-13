import { describe, expect, it } from "vitest";

import { readableName } from "./name";

describe("readableName", () => {
	it("should turn a name in capitals to title case when its words are long", () => {
		const expectedResult = "Berkshire Hathaway Inc";

		const result = readableName("BERKSHIRE HATHAWAY INC");

		expect(result).toBe(expectedResult);
	});

	it("should drop the state tag when the name ends with one", () => {
		const expectedResult = "Danaher Corp";

		const result = readableName("DANAHER CORP /DE/");

		expect(result).toBe(expectedResult);
	});

	it("should keep a word as filed when it has a lower case letter", () => {
		const expectedResult = "iSHARES Trust";

		const result = readableName("iSHARES TRUST");

		expect(result).toBe(expectedResult);
	});

	it("should turn the words in capitals to title case when the name mixes cases", () => {
		const expectedResult = "CVS Health Corp";

		const result = readableName("CVS HEALTH Corp");

		expect(result).toBe(expectedResult);
	});

	it("should keep a word in capitals when it has three letters or fewer", () => {
		const expectedResult = "AES Corp";

		const result = readableName("AES CORP");

		expect(result).toBe(expectedResult);
	});

	it("should turn a short word to title case when it is a common word", () => {
		const expectedResult = "Ford Motor Co";

		const result = readableName("FORD MOTOR CO");

		expect(result).toBe(expectedResult);
	});

	it("should keep a word in capitals when it has no vowel", () => {
		const expectedResult = "WSFS Financial Corp";

		const result = readableName("WSFS FINANCIAL CORP");

		expect(result).toBe(expectedResult);
	});

	it("should keep a word in capitals when it holds an ampersand", () => {
		const expectedResult = "PROCTER&GAMBLE Co";

		const result = readableName("PROCTER&GAMBLE CO");

		expect(result).toBe(expectedResult);
	});

	it("should write a linking word in lower case when it is not the first word", () => {
		const expectedResult = "Bank of America Corp";

		const result = readableName("BANK OF AMERICA CORP");

		expect(result).toBe(expectedResult);
	});

	it("should keep the first word in title case when it is a linking word", () => {
		const expectedResult = "The Cooper Companies";

		const result = readableName("THE COOPER COMPANIES");

		expect(result).toBe(expectedResult);
	});

	it("should capitalise each part when a word holds a dash or a slash", () => {
		const expectedResult = "Cullen/Frost Coca-Cola";

		const result = readableName("CULLEN/FROST COCA-COLA");

		expect(result).toBe(expectedResult);
	});

	it("should keep the letter after an apostrophe in lower case when a word holds one", () => {
		const expectedResult = "Macy's Inc";

		const result = readableName("MACY'S INC");

		expect(result).toBe(expectedResult);
	});

	it("should capitalise the letter after Mc when a word starts with MC", () => {
		const expectedResult = "McKesson Corp";

		const result = readableName("MCKESSON CORP");

		expect(result).toBe(expectedResult);
	});

	it("should keep a word in capitals when it holds a digit", () => {
		const expectedResult = "21VIANET Group";

		const result = readableName("21VIANET GROUP");

		expect(result).toBe(expectedResult);
	});

	it("should drop the state tag when it has no closing slash", () => {
		const expectedResult = "Emtec Inc";

		const result = readableName("EMTEC INC/NJ");

		expect(result).toBe(expectedResult);
	});

	it("should drop the state tag when it is filed with backslashes", () => {
		const expectedResult = "Zoran Corp";

		const result = readableName("ZORAN CORP \\DE\\");

		expect(result).toBe(expectedResult);
	});

	it("should capitalise the letter after the apostrophe when one letter comes before it", () => {
		const expectedResult = "O'Donnell Strategic Industrial";

		const result = readableName("O'DONNELL STRATEGIC INDUSTRIAL");

		expect(result).toBe(expectedResult);
	});
});
