import type { CreateTodoDTO } from "../dtos/todos/create-todo.dto.ts";
import type { UpdateTodoDTO } from "../dtos/todos/update-todo.dto.ts";
import type { TodoEntity } from "../entities/todo.entity.ts";

export abstract class TodoRepository {
	abstract getAll(): Promise<TodoEntity[]>;
	abstract getByID(id: number): Promise<TodoEntity | undefined>; // undefined porque puede no ser un buen id

	abstract create(createTodoDTO: CreateTodoDTO): Promise<TodoEntity>;

	abstract updateByID(
		updateTodoDTO: UpdateTodoDTO,
	): Promise<TodoEntity | undefined>;

	abstract deleteByID(id: number): Promise<TodoEntity | undefined>;
}
