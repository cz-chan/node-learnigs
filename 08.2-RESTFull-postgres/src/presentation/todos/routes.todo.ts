import { Router } from "express";
import { TodoController } from "./controller.todo.ts";
import { TodoDatasourceImpl } from "../../infrastructure/datasources/todo.datasource.implementation.ts";
import { TodoRepositoryImpl } from "../../infrastructure/repositories/rodo.repository.implementation.ts";

export class TodoRoutes {
	static get routes(): Router {
		const router = Router();

		// gracias a la creación del todoRepository en el constructor del controller tengo que crear el datasource
		const datasource = new TodoDatasourceImpl();
		const todoRepo = new TodoRepositoryImpl(datasource);

		// no es buena práctoca pq puede llegar a un punto que tengas tantas rutas
		// que se vaya de madre el archivo
		const todoController = new TodoController(todoRepo);

		// routes.get("/", todoController.getTodos); // es lo mismo pero simplificado
		router.get("/", (req, resp) => todoController.getTodos(req, resp));

		//":id" sintaxis especial de express y es la ruta que dice que vamos a poder recibir un id
		router.get("/:id", (req, resp) => todoController.getTodoById(req, resp));

		// método de post
		router.post("/", todoController.createTodo);

		// método de put
		router.put("/:id", todoController.updateTodo);

		// método de delete
		router.delete("/:id", todoController.deleteTodo);

		return router;
	}
}
