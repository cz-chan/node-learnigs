// lugar donde controlas las peticiones, el CRUD

import type { Request, Response } from "express"; // deben ser de express

const todos = [
	{ id: 1, text: "Buy milk", completedAt: new Date() },
	{ id: 2, text: "Buy eggs", completedAt: null },
	{ id: 3, text: "Buy plants", completedAt: new Date() },
];

export class TodoController {
	//* DI (denpendency injection) por lo que no van a haber métodos estáticos
	constructor() {}

	public getTodos = (req: Request, resp: Response) => {
		return resp.json(todos);
	};

	public getTodoById = (req: Request, resp: Response) => {
		const raw = req.params.id;
		const id = raw === undefined || isNaN(+raw) ? null : +raw;

		if (id === null) return resp.status(400).json({ error: "Invalid ID" });

		const todo = todos.find((todo) => todo.id === id);

		return todo
			? resp.json(todo)
			: resp.status(404).json({ error: `TODO with id ${id} does not exist` });
	};

	public createTodo = (req: Request, resp: Response) => {
		const body = req.body;
		const { text } = body;

		if (!text)
			return resp.status(400).json({ error: "Text property is required" });

		const newTodo = {
			id: todos.length + 1, // esto es falla de seguridad porque pueden haber 2 personas insertando a la vez
			completedAt: new Date(),
			text: text,
		};

		todos.push(newTodo);

		resp.json(body);
	};

	public updateTodo = (req: Request, resp: Response) => {
		// la validación con el id es igual al get por lo que si es Copy/Paste, se tiene qeu abstraer
		const raw = req.params.id; // id crudo, sea lo que sea
		const id = raw === undefined || isNaN(+raw) ? null : +raw;

		if (id === null) return resp.status(400).json({ error: "Invalid ID" });

		const todo = todos.find((todo) => todo.id === id);
		if (!todo)
			return resp.status(400).json({ error: `Todo with id ${id} not found` });

		const { text, completedAt } = req.body;

		todo.text = text || todo.text;

		completedAt === "null"
			? (todo.completedAt = null)
			: (todo.completedAt = new Date(completedAt || todo.completedAt));
		resp.json(todo);
	};

	public deleteTodo = (req: Request, resp: Response) => {
		const raw = req.params.id; // id crudo, sea lo que sea
		const id = raw === undefined || isNaN(+raw) ? null : +raw;

		if (id === null) return resp.status(400).json({ error: "Invalid ID" });

		const todo = todos.find((todo) => todo.id === id);
		if (!todo)
			return resp.status(404).json({ error: `Todo with id ${id} not found` });

		todos.splice(todos.indexOf(todo), 1); // devuelvo el todo eliminado

		resp.json(todo);
	};
}
