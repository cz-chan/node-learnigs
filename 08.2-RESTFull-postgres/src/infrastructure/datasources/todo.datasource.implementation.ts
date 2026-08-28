import type { TodoDatasource } from "../../domain/datasources/todo.datasource.ts";
import type { CreateTodoDTO } from "../../domain/dtos/todos/create-todo.dto.ts";
import type { UpdateTodoDTO } from "../../domain/dtos/todos/update-todo.dto.ts";
import { TodoEntity } from "../../domain/entities/todo.entity.ts";
import { CustomError } from "../../domain/errors/custom.error.ts";
import { db } from "../../prisma/db.ts";

export class TodoDatasourceImpl implements TodoDatasource {
	async getAll(): Promise<TodoEntity[]> {
		const todos = await db.orm.public.Todo.all();

		return todos.map((todo) => TodoEntity.fromObject(todo));
	}

	async getByID(id: number): Promise<TodoEntity | undefined> {
		const todo = await db.orm.public.Todo.first({ id: id });

		if (!todo) throw CustomError.notFound(`todo with id ${id} not found`);

		return TodoEntity.fromObject(todo);
	}

	async create(createTodoDTO: CreateTodoDTO): Promise<TodoEntity> {
		const todo = await db.orm.public.Todo.create({
			text: createTodoDTO.text,
		});

		return TodoEntity.fromObject(todo);
	}

	async updateByID(
		updateTodoDTO: UpdateTodoDTO,
	): Promise<TodoEntity | undefined> {
		// usamos esta validación para no volver a validar el id ya uqe lo hicimos en el getByID
		const todo = await this.getByID(updateTodoDTO.id);
		if (!todo)
			throw CustomError.notFound(`todo with id ${updateTodoDTO.id} not found`);

		const updatedTodo = await db.orm.public.Todo.where({
			id: updateTodoDTO.id,
		}).update(updateTodoDTO.values);

		if (!updatedTodo)
			throw CustomError.badRequest(
				`todo with id ${updateTodoDTO.id} was not possible to update it`,
			);

		return TodoEntity.fromObject(updatedTodo);
	}

	async deleteByID(id: number): Promise<TodoEntity | undefined> {
		const todo = await this.getByID(id);

		if (!todo) throw CustomError.notFound(`todo with id ${id} not found`);

		const deletedTodo = await db.orm.public.Todo.where({ id: id }).delete();

		if (!deletedTodo)
			throw CustomError.internal(
				`todo with id ${id} was not possible to delete it now. Please, try again later.`,
			);

		return TodoEntity.fromObject(deletedTodo);
	}
}
