import { getUUID } from "../../../02-bases/src/plugins/get-uuid-native.plugin.js";

describe("plugin/get-uuid", () => {
	it("should be return string with 36 characters", () => {
		expect(typeof getUUID()).toBe("string");
		expect(getUUID().length).toBe(36);
	});
});
