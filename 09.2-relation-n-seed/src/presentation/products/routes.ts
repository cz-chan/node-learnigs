import { Router } from "express";
import { ProductController } from "./controller.ts";
import { AuthMiddleware } from "../middlewares/auth.middleware.ts";
import { ProductService } from "../services/product.service.ts";

export class ProductRoutes {
	static get routes(): Router {
		const router = Router();

		// middleware
		const middleware = [AuthMiddleware.validateJWT];

		const productService = new ProductService();

		// si no le pasas el service puede qeu se tire esperando una respuesta al hacer el
		// getCategory o que pete, en mi caso, ha estado esperando la respuesta y ha saltado el limit
		const productController = new ProductController(productService);

		// RUTAS DEL /PRODUCT
		router.get("/", ...middleware, productController.getProducts); // obtener productos
		router.post("/", ...middleware, productController.createProduct); // subir producto

		// deberían haber tb:
		// router.put() // actualizar
		// router.delete() // borrar

		return router;
	}
}
