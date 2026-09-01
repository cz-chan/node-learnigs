import { Router } from "express";
import { CategoryController } from "./controller.ts";

export class CategoryRoutes {
	static get routes(): Router {
		const router = Router();

		// necesitas el corntrolador d elas categorias para poder usar sus métodos
		const controller = new CategoryController();

		// definimos las rutas y para que estas rutas puedan llamar a los métodos, necesitan estar
		// creados en el controller en forma de arrow porque no lo estamos ejecutando aquí mismo
		// (no "pierden" el this)
		router.get("/", controller.getCategories);
		router.post("/", controller.createCategory);

		return router;
	}
}
