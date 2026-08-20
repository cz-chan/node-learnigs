import { getOriginFileName } from "../../../src/config/helpers/origin.ts";

describe("origin.ts test", () => {
	it("should be return the fileName path", () => {
		const hardcodePath = "origin.ts";
		const path = getOriginFileName(hardcodePath);

		expect(path).toBe(hardcodePath.split(".")[0]);
	});
});
