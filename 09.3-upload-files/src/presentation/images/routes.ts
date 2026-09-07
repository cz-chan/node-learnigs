/*
la utilidad aquí es que el usuairo (final o frontend) puedan llegar al 
enpoint y perdit un GET con /users/images/{UUID_DE_LA_IMAGE}.{ext} y le 
devuelva la imagen.
Si no hubiera, respondería un error
*/

import { Router } from "express";
import { AuthMiddleware } from "../middlewares/auth.middleware.ts";
import { ImagesController } from "./controller.ts";
import { ImageService } from "../services/image.service.ts";
import { FsStorageAdapter } from "../../config/storage/storage.adapter.ts";

export class ImageRoutes {
	static get routes(): Router {
		const router = Router();

		// lso usuarios no deberían poder acceder a las imágenes si no tienen su token
		const middleware = [AuthMiddleware.validateJWT];

		const storage = new FsStorageAdapter();
		const imageService = new ImageService(storage);
		const controller = new ImagesController(imageService);

		// los filtros a usar son los types (tengo el const) y el propio id (uuid.validator)
		router.get("/:type/:id", ...middleware, controller.getImage);

		return router;
	}
}
