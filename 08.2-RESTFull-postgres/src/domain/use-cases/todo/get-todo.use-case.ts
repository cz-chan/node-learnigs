import type { TodoEntity } from "../../entities/todo.entity.ts";
import type { TodoRepository } from "../../repositories/todo.repository.ts";

export interface GetTodoUseCase {
	execute(id: number): Promise<TodoEntity | undefined>;
}

export class GetTodo implements GetTodoUseCase {
	private readonly repository: TodoRepository;

	constructor(repository: TodoRepository) {
		this.repository = repository;
	}

	execute(id: number): Promise<TodoEntity | undefined> {
		return this.repository.getByID(id);
	}
}
