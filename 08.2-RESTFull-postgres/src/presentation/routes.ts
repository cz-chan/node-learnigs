/*
rutas que va a tener la aplicación, todas se van a ver desde aquí 
(todos, auth, clients, products...)
*/

import { Router } from "express";
import { TodoRoutes } from "./todos/routes.todo.ts";

export class AppRoutes {
	static get routes(): Router {
		const router = Router();

		// no es buena práctica pq puede llegar a un punto que tengas tantas rutas
		// que se vaya de madre el archivo
		// const todoController = new TodoController();

		// routes.get("/api/todos", todoController.getTodos); // es lo mismo pero simplificado
		// routes.get("/api/todos", (req, resp) => todoController.getTodos(req, resp));
		// se pasa el router, NO un handler: use() monta el sub-router
		router.use("/api/todos", TodoRoutes.routes);

		return router;
	}
}
