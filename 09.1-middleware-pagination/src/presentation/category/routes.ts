import { Router } from "express";
import { CategoryController } from "./controller.ts";
import { AuthMiddleware } from "../middlewares/auth.middleware.ts";
import { CategoryServices } from "../services/category.service.ts";

export class CategoryRoutes {
	static get routes(): Router {
		const router = Router();
		const middleware = [AuthMiddleware.validateJWT];

		const categoryService = new CategoryServices();

		// necesitas el corntrolador d elas categorias para poder usar sus métodos
		const controller = new CategoryController(categoryService);

		// definimos las rutas y para que estas rutas puedan llamar a los métodos, necesitan estar
		// creados en el controller en forma de arrow porque no lo estamos ejecutando aquí mismo
		// (no "pierden" el this)
		router.get("/", ...middleware, controller.getCategories);

		// en el post es donde vas a tener el middleware, necesita permisos para escribir
		// los middlewares van entre la ruta y el controller, y se ejecutan en orden
		router.post("/", ...middleware, controller.createCategory);

		return router;
	}
}
