import { Router } from "express";
import { ProductController } from "./controller.ts";
import { AuthMiddleware } from "../middlewares/auth.middleware.ts";

export class ProductRoutes {
	static get routes(): Router {
		const router = Router();

		// middleware
		const middleware = [AuthMiddleware.validateJWT];

		const productController = new ProductController();

		// RUTAS DEL /PRODUCT
		router.get("/", ...middleware, productController.getProducts); // obtener productos
		router.post("/", ...middleware, productController.createProduct); // subir producto

		// deberían haber tb:
		// router.put() // actualizar
		// router.delete() // borrar

		return router;
	}
}
