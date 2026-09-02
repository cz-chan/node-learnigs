import { Router } from "express";
import { AuthRoutes } from "./auth/routes.ts";
import { CategoryRoutes } from "./category/routes.ts";

export class AppRoutes {
	static get routes(): Router {
		const router = Router();

		router.use("/api/auth/", AuthRoutes.routes);

		// asigno las rutas que he creado con el "/" en el prsentation/category/rouest a algún path de mi app
		router.use("/api/categories/", CategoryRoutes.routes);

		return router;
	}
}
