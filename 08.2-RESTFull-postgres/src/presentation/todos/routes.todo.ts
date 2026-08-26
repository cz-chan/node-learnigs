/*
es parecido al routes general pero aquí estoy asumiendo en el "/" que el middleware,
que es la ruotes general, el path que me está pasando "api/todos" va a ser el punto
de entrada de esta ruta porque así solo se verá afectada la ruta que está en el routes
de más arriba y no tendré qeu cambiar nada en elementos más profundos 

por ejemplo, si algún dia quiero usar "/api/v2/todos" solo tendría que cambiarlo en el 
"src/routes.ts"

y este routes.todo.ts el que pasa a llamar a los todos que están ahora en el controller.todo.ts
*/

import { Router } from "express";
import { TodoController } from "./controller.todo.ts";

export class TodoRoutes {
	static get routes(): Router {
		const router = Router();

		// no es buena práctoca pq puede llegar a un punto que tengas tantas rutas
		// que se vaya de madre el archivo
		const todoController = new TodoController();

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
