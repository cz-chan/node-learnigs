import type { Request, Response } from "express"; // deben ser de express

export class TodoController {
	//* DI (denpendency injection) por lo que no van a haber métodos estáticos
	constructor() {}

	public getTodos = (req: Request, resp: Response) => {
		return resp.json([
			{ id: 1, text: "Buy milk", createdAt: new Date() },
			{ id: 2, text: "Buy eggs", createdAt: null },
			{ id: 3, text: "Buy plants", createdAt: new Date() },
		]);
	};
}
