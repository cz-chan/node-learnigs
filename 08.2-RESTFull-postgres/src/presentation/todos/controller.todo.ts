// lugar donde controlas las peticiones, el CRUD

import type { Request, Response } from "express"; // deben ser de express
import { CreateTodoDTO } from "../../domain/dtos/todos/create-todo.dto.ts";
import { UpdateTodoDTO } from "../../domain/dtos/todos/update-todo.dto.ts";
import { CustomError } from "../../domain/errors/custom.error.ts";
import type { TodoRepository } from "../../domain/repositories/todo.repository.ts";
import { CreateTodo } from "../../domain/use-cases/todo/create-todo.use-case.ts";
import { DeleteTodo } from "../../domain/use-cases/todo/delete-todo.use-case.ts";
import { GetAllTodos } from "../../domain/use-cases/todo/get-all-todos.use-case.ts";
import { GetTodo } from "../../domain/use-cases/todo/get-todo.use-case.ts";
import { UpdateTodo } from "../../domain/use-cases/todo/update-todo.use-case.ts";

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

	/*
	 * El id llega siempre como string por la URL. Lanza en vez de devolver null para
	 * que el error salga por el mismo sitio que todos los demás (el errorHandler).
	 * Number.isInteger y no isNaN: +"1.5" y +" " pasarían un isNaN.
	 */
	private parseId = (raw: string | string[] | undefined): number => {
		// req.params.id es string | string[] | undefined: los wildcards ({*splat}) dan arrays
		const id = Array.isArray(raw) ? NaN : Number(raw);

		if (!raw || !Number.isInteger(id) || id < 1)
			throw CustomError.badRequest(`The id "${raw}" must be a valid number`);

		return id;
	};

	/*
	 * express recomendaba (<v5) NO USAR métodos async en estas funciones, ahora ya se
	 * puede por el tema de errores: Express 5 llama a next(err) solo cuando un handler
	 * async rechaza o lanza, así que no hay try/catch ni .catch() en todo el archivo,
	 * todo cae en el errorHandler.
	 * Ver: expressjs.com/en/guide/migrating-5.html -> "Rejected promises"
	 */
	public getTodos = async (_req: Request, resp: Response) => {
		const todos = await new GetAllTodos(this.todoRepository).execute();

		resp.json(todos);
	};

	public getTodoById = async (req: Request, resp: Response) => {
		const id = this.parseId(req.params.id);

		const todo = await new GetTodo(this.todoRepository).execute(id);

		resp.json(todo);
	};

	public createTodo = async (req: Request, resp: Response) => {
		const [error, createTodoDto] = CreateTodoDTO.create(req.body);
		/*
		 * compruebo el DTO y no el error: al desestructurar la tupla en dos consts,
		 * TS pierde la correlación entre ambas ramas de [string, undefined] | [undefined, DTO]
		 * (solo la mantiene si el discriminante es un tipo literal, y "string" no lo es),
		 * así que comprobar "error" no estrecharía "createTodoDto". El ?? cubre el hueco.
		 */
		if (!createTodoDto)
			throw CustomError.badRequest(error ?? "Invalid body for a todo");

		const todo = await new CreateTodo(this.todoRepository).execute(
			createTodoDto,
		);

		resp.status(201).json(todo); // la creación es un 201, por defecto, si no se pone, es 200
	};

	public updateTodo = async (req: Request, resp: Response) => {
		// aquí no llamo a parseId: UpdateTodoDTO.update() ya valida el id
		const [error, updatedTodoDto] = UpdateTodoDTO.update({
			id: req.params.id,
			...req.body, // como se firma se desestruc.
		});
		// mismo motivo que en createTodo: compruebo el DTO, no el error
		if (!updatedTodoDto)
			throw CustomError.badRequest(error ?? "Invalid body for a todo");

		const todo = await new UpdateTodo(this.todoRepository).execute(
			updatedTodoDto,
		);

		resp.json(todo);
	};

	public deleteTodo = async (req: Request, resp: Response) => {
		const id = this.parseId(req.params.id);

		// el datasource ya lanza el 404 si no existe
		const todo = await new DeleteTodo(this.todoRepository).execute(id);

		resp.json(todo);
	};
}
