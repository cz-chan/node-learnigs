import { Router } from "express";
import { AuthRoutes } from "./auth/routes.ts";
import { CategoryRoutes } from "./category/routes.ts";
import { ProductRoutes } from "./products/routes.ts";
import { FileUploadRoutes } from "./file-upload/routes.ts";
import { ImageRoutes } from "./images/routes.ts";

export class AppRoutes {
	static get routes(): Router {
		const router = Router();

		router.use("/api/auth/", AuthRoutes.routes);

		// asigno las rutas que he creado con el "/" en el prsentation/category/rouest a algún path de mi app
		router.use("/api/categories/", CategoryRoutes.routes);

		router.use("/api/products/", ProductRoutes.routes);

		router.use("/api/files/", FileUploadRoutes.routes);

		// ruta donde van a estar todas las imágenes
		router.use("/api/images/", ImageRoutes.routes);

		return router;
	}
}
