import { describe, expect, it } from "vitest";

import {
	FailedScreenerRequest,
	InvalidScreenerFile,
	UnequalColumnLengths,
	UnexpectedSchemaVersion,
} from "./errors";

describe("FailedScreenerRequest", () => {
	it("should name the reason in a reason tail when constructed with a reason", () => {
		const failure = new FailedScreenerRequest("HTTP status 404");

		const expectedResult =
			"[FailedScreenerRequest] The screener file did not load, Reason: 'HTTP status 404'";

		const result = failure.message;

		expect(result).toBe(expectedResult);
	});

	it("should carry a null reason when constructed without a reason", () => {
		const failure = new FailedScreenerRequest();

		const expectedResult = null;

		const result = failure.reason;

		expect(result).toBe(expectedResult);
	});
});

describe("UnexpectedSchemaVersion", () => {
	it("should name the version in an input tail when constructed with a number", () => {
		const failure = new UnexpectedSchemaVersion(2);

		const expectedResult =
			"[UnexpectedSchemaVersion] The screener file has a schema version the app does not read, Input: '2'";

		const result = failure.message;

		expect(result).toBe(expectedResult);
	});

	it("should mark a text apart from a number when constructed with the text 1", () => {
		const failure = new UnexpectedSchemaVersion("1");

		const expectedResult = 'the text "1"';

		const result = failure.version;

		expect(result).toBe(expectedResult);
	});

	it("should escape a quote in the text when constructed with a text that holds one", () => {
		const failure = new UnexpectedSchemaVersion('1"x');

		const expectedResult = 'the text "1\\"x"';

		const result = failure.version;

		expect(result).toBe(expectedResult);
	});

	it("should name the kind of value when constructed with an object", () => {
		const failure = new UnexpectedSchemaVersion({ major: 1 });

		const expectedResult = "an object";

		const result = failure.version;

		expect(result).toBe(expectedResult);
	});

	it("should name the kind of value when constructed with an array", () => {
		const failure = new UnexpectedSchemaVersion([1]);

		const expectedResult = "an array";

		const result = failure.version;

		expect(result).toBe(expectedResult);
	});

	it("should name undefined when constructed without a version", () => {
		const failure = new UnexpectedSchemaVersion(undefined);

		const expectedResult = "undefined";

		const result = failure.version;

		expect(result).toBe(expectedResult);
	});

	it("should take its own class name as the error name when constructed", () => {
		const failure = new UnexpectedSchemaVersion(2);

		const expectedResult = "UnexpectedSchemaVersion";

		const result = failure.name;

		expect(result).toBe(expectedResult);
	});
});

describe("UnequalColumnLengths", () => {
	it("should name both lengths in a reason tail when constructed", () => {
		const failure = new UnequalColumnLengths("ticker", 5, 6);

		const expectedResult =
			"[UnequalColumnLengths] Two columns of the screener file differ in length, Reason: 'ticker has 5 entries, cik has 6'";

		const result = failure.message;

		expect(result).toBe(expectedResult);
	});
});

describe("InvalidScreenerFile", () => {
	it("should name the reason in a reason tail when constructed", () => {
		const failure = new InvalidScreenerFile("column name is not an array");

		const expectedResult =
			"[InvalidScreenerFile] The screener file does not match its schema, Reason: 'column name is not an array'";

		const result = failure.message;

		expect(result).toBe(expectedResult);
	});
});
