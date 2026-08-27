import type { CreateTodoDTO } from "../../dtos/todos/create-todo.dto.ts";
import type { TodoEntity } from "../../entities/todo.entity.ts";
import type { TodoRepository } from "../../repositories/todo.repository.ts";

export interface CreateTodoUseCase {
	execute(dot: CreateTodoDTO): Promise<TodoEntity>;
}

export class CreateTodo implements CreateTodoUseCase {
	private readonly repository: TodoRepository;

	constructor(repository: TodoRepository) {
		this.repository = repository;
	}

	execute(dto: CreateTodoDTO): Promise<TodoEntity> {
		return this.repository.create(dto);
	}
}
