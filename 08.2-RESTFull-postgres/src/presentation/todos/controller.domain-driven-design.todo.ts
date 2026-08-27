// lugar donde controlas las peticiones, el CRUD

import type { Request, Response } from "express"; // deben ser de express
import { db } from "../../prisma/db.ts";
import { CreateTodoDTO } from "../../domain/dtos/todos/create-todo.dto.ts";
import { UpdateTodoDTO } from "../../domain/dtos/todos/update-todo.dto.ts";
import type { TodoRepository } from "../../domain/repositories/todo.repository.ts";

export class TodoController {
	//* DI (denpendency injection) por lo que no van a haber métodos estáticos
	/*
	 * OJO: aquí NO puedo usar "parameter properties": constructor(private readonly todoRepository: X).
	 * Node ejecuta el .ts en "strip-only mode": SOLO borra los tipos (los sustituye por espacios), no
	 * transforma el código. Una parameter property no es un tipo que se pueda borrar: obliga a GENERAR
	 * un "this.todoRepository = todoRepository", y eso strip-only no lo hace -> ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX.
	 * Por eso declaro el campo y asigno a mano (sintaxis borrable). Mismo motivo que enum y namespace.
	 */
	private readonly todoRepository: TodoRepository;

	constructor(todoRepository: TodoRepository) {
		this.todoRepository = todoRepository;
	}

	public getTodos = async (req: Request, resp: Response) => {
		const todos = await this.todoRepository.getAll();

		return resp.json(todos);
	};

	public getTodoById = async (req: Request, resp: Response) => {
		const raw = req.params.id;
		const id = raw === undefined || isNaN(+raw) ? null : +raw;

		if (id === null) return resp.status(400).json({ error: "Invalid ID" });

		try {
			const todo = await this.todoRepository.getByID(id);
			return resp.json(todo); // tienes que poner el return pq una vez que acabe, no hay nada más que ejecutar, pero si hubiera algo después del trycatch, no puedes colocarlo y tendrías que cambiar a otro
		} catch (error) {
			resp.status(400).json({ error });
		}
	};

	public createTodo = async (req: Request, resp: Response) => {
		const [error, createTodoDto] = CreateTodoDTO.create(req.body);

		if (!createTodoDto) return resp.status(400).json({ error: error });

		const todo = await this.todoRepository.create(createTodoDto);
		resp.json(todo);
	};

	public updateTodo = async (req: Request, resp: Response) => {
		const raw = req.params.id; // id crudo, sea lo que sea
		const id = raw === undefined || isNaN(+raw) ? null : +raw;

		const [error, updatedTodoDto] = UpdateTodoDTO.update({ id, ...req.body }); // como se firma se desestruc.
		if (!updatedTodoDto) return resp.status(400).json({ error: error });

		try {
			const todo = await this.todoRepository.updateByID(updatedTodoDto);
			return resp.json(todo); // tienes que poner el return pq una vez que acabe, no hay nada más que ejecutar, pero si hubiera algo después del trycatch, no puedes colocarlo y tendrías que cambiar a otro
		} catch (error) {
			resp.status(400).json({ error });
		}
	};

	public deleteTodo = async (req: Request, resp: Response) => {
		const raw = req.params.id; // id crudo, sea lo que sea
		const id = raw === undefined || isNaN(+raw) ? null : +raw;

		if (id === null) return resp.status(400).json({ error: "Invalid ID" });

		// const todo = todos.find((todo) => todo.id === id);
		const deletedTodo = await this.todoRepository.deleteByID(id);

		if (!deletedTodo)
			return resp.status(404).json({ error: `Todo with id ${id} not found` });

		resp.json(deletedTodo);
	};
}
