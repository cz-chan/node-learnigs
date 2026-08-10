// se puede escribir it o también test: 'test("should be true", () => ...'
describe("Test in the app file", () => {
	it("should be 19", () => {
		// 1. ARRANGE
		const numA: number = 10;
		const numbB: number = 9;

		// 2. ACT
		const result = numA + numbB;

		// 3. ASSERT
		expect(result).toBe(19);
	});
});
