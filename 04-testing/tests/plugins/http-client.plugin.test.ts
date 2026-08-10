import { withAxios } from "../../../02-bases/src/plugins/http-client.axios.plugin.js";

describe("plugin/http-client", () => {
	it("should be return a string", async () => {
		const data = await withAxios.get(
			"https://jsonplaceholder.typicode.com/todos/1",
		);

		expect(data).toEqual({
			userId: 1,
			id: 1,
			title: "delectus aut autem",
			completed: expect.any(Boolean),
		});
	});

	it("http axios should have POST, PUT, and DELETE methods", async () => {
		const post = withAxios.post(); // formas distintas de hacerlo

		await expect(post).rejects.toBe("Not implemented");
		await expect(withAxios.put()).rejects.toBe("Not implemented");
		await expect(withAxios.delete()).rejects.toBe("Not implemented");
	});
});
