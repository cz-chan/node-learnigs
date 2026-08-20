import { getOriginFileName } from "../../../src/config/helpers/origin.ts";

describe("origin.ts test", () => {
	const hardcodePath = "origin.ts";
	const expected = "origin";

	it("should be return the fileName hardcoded path", () => {
		const path = getOriginFileName(hardcodePath);

		expect(path).toBe(expected);
	});
	it("should be return the fileName hardcoded path", () => {
		const path = getOriginFileName(import.meta.filename);

		expect(path).toBe(expected);
	});
});
