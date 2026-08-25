// lugar donde controlas las peticiones, el CRUD

import type { Request, Response } from "express"; // deben ser de express

const todos = [
	{ id: 1, text: "Buy milk", createdAt: new Date() },
	{ id: 2, text: "Buy eggs", createdAt: null },
	{ id: 3, text: "Buy plants", createdAt: new Date() },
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

		resp.json({ id });
	};

	public createTodo = (req: Request, resp: Response) => {
		// los ids los debería crear SIEMPRE el backend (uuid es excepción y condiciones especiales)
		const body = req.body; // lo más común es que sea un json el body pero aún así hay qeu explicitarlo

		resp.json(body);
	};
}
