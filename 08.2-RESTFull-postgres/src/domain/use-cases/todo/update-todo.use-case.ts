import type { UpdateTodoDTO } from "../../dtos/todos/update-todo.dto.ts";
import type { TodoEntity } from "../../entities/todo.entity.ts";
import type { TodoRepository } from "../../repositories/todo.repository.ts";

export interface UpdateTodoUseCase {
	execute(dto: UpdateTodoDTO): Promise<TodoEntity | undefined>;
}

export class UpdateTodo implements UpdateTodoUseCase {
	private readonly repository: TodoRepository;

	constructor(repository: TodoRepository) {
		this.repository = repository;
	}

	execute(dto: UpdateTodoDTO): Promise<TodoEntity | undefined> {
		return this.repository.updateByID(dto);
	}
}
