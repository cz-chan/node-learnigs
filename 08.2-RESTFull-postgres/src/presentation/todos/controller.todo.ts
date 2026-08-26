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
		/*
		da como resultado un string y no debes hacer conversión de tipos (===), para convertirlo a un número, simplemenbte le pasas un "+" delante. El problema, y no problema a la vez, es que si pasan un id que no se puede pasar a number, como "fghjk", dará null y eso está bien porque le dices que no existe ese id pero quizá no sea la mejor manera de devolver ese error
		
		de esta forma "const id = +req.params.id;" puede venir undefined y no la estoy controlando, 
		necesitaría una forma de gestionar el undefined y gestionar su conversión
		*/

		const raw = req.params.id; // id crudo, sea lo que sea

		/*
		pedimos si es undefined o si al pasarlo a formato número de da NaN (no sería number), 
		entonces devolvemos null, sino dejamos el raw pero en forma de number
		*/
		const id = raw === undefined || isNaN(+raw) ? null : +raw;

		// controlas el error del null a través de un status 400 (no puede ser un 200, no ha ido bien)
		if (id === null) return resp.status(400).json({ error: "Invalid ID" });

		// si todo ha ido bien, creas el todo y lo devuelves pero si no ha ido bien, pasas el error (404)
		const todo = todos.find((todo) => todo.id === id); // el id del todo es = al que te han pasado

		return todo
			? resp.json(todo)
			: resp.status(404).json({ error: `TODO with id ${id} does not exist` });
	};

	public createTodo = (req: Request, resp: Response) => {
		// los ids los debería crear SIEMPRE el backend (uuid es excepción y condiciones especiales)
		const body = req.body; // lo más común es que sea un json el body pero aún así hay qeu explicitarlo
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
		// if (!text)
		// 	return resp.status(400).json({ error: "Text property is required" }); // puede o no querer actualizar el text

		todo.text = text || todo.text; // es igual al text si viene el text, sino va a seguir igual

		completedAt === "null"
			? (todo.completedAt = null)
			: (todo.completedAt = new Date(completedAt || todo.completedAt));

		// todo.text = text -> esto mutaporque pasa por referencia
		//! esto pasa por referencia y NUNCA deberíamos mutar las referencias.
		// para resolver esta referencia:
		// todos.forEach((todo, index) => {
		// 	if (todo.id === id) {
		// 		todos[index] = todo;
		// 	}
		// });

		resp.json(todo);
	};

	public deleteTodo = (req: Request, resp: Response) => {
		// la validación con el id es igual al get por lo que si es Copy/Paste, se tiene qeu abstraer
		const raw = req.params.id; // id crudo, sea lo que sea
		const id = raw === undefined || isNaN(+raw) ? null : +raw;

		if (id === null) return resp.status(400).json({ error: "Invalid ID" });

		const todo = todos.find((todo) => todo.id === id);
		if (!todo)
			return resp.status(404).json({ error: `Todo with id ${id} not found` });

		/*
			el splice me permite eliminar un elemento del array: 
			- el primero argumento es desde donde empieza a contar, es decir, exactamente qué es lo que
			quiero cortar. En mi caso, es un indexOf que es de tipo todo (el que quiero eliminar)
			- el segundo argumento es la cantidad de elementos que quiero eliminar, en este caso 1 único
		*/
		todos.splice(todos.indexOf(todo), 1); // devuelvo el todo eliminado

		resp.json(todo);
	};
}
