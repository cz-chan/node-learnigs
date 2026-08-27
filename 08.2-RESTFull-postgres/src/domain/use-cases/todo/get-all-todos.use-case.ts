import type { TodoEntity } from "../../entities/todo.entity.ts";
import type { TodoRepository } from "../../repositories/todo.repository.ts";

export interface GetAllTodosUseCase {
	execute(): Promise<TodoEntity[] | undefined>;
}

export class GetAllTodos implements GetAllTodosUseCase {
	private readonly repository: TodoRepository;

	constructor(repository: TodoRepository) {
		this.repository = repository;
	}

	execute(): Promise<TodoEntity[] | undefined> {
		return this.repository.getAll();
	}
}
