import type { TodoDatasource } from "../../domain/datasources/todo.datasource.ts";
import type { CreateTodoDTO } from "../../domain/dtos/todos/create-todo.dto.ts";
import type { UpdateTodoDTO } from "../../domain/dtos/todos/update-todo.dto.ts";
import type { TodoEntity } from "../../domain/entities/todo.entity.ts";
import type { TodoRepository } from "../../domain/repositories/todo.repository.ts";

export class TodoRepositoryImpl implements TodoRepository {
	private readonly datasource: TodoDatasource;

	constructor(datasource: TodoDatasource) {
		this.datasource = datasource;
	}

	getAll(): Promise<TodoEntity[]> {
		return this.datasource.getAll();
	}
	getByID(id: number): Promise<TodoEntity | undefined> {
		return this.datasource.getByID(id);
	}
	create(createTodoDTO: CreateTodoDTO): Promise<TodoEntity> {
		return this.datasource.create(createTodoDTO);
	}
	updateByID(updateTodoDTO: UpdateTodoDTO): Promise<TodoEntity | undefined> {
		return this.datasource.updateByID(updateTodoDTO);
	}
	deleteByID(id: number): Promise<TodoEntity | undefined> {
		return this.datasource.deleteByID(id);
	}
}
