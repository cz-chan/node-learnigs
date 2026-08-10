// se puede escribir it o también test: 'test("should be true", () => ...'
describe("Test in the app file", () => {
	it("should be 19", () => {
		// 1. ARRANGE
		const numA: number = 9;
		const numbB: number = 10;

		// 2. ACT
		const result = numA + numbB;

		// 3. ASSERT
		expect(result).toBe(19);
	});
});
