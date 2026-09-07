import { Router } from "express";
import { AuthMiddleware } from "../middlewares/auth.middleware.ts";
import { UploadFilesController } from "./controller.ts";
import { FileUploadService } from "../services/file-upload.service.ts";
import { UUID } from "../../config/uuid/uuid.adapter.ts";
import {
	VALID_EXTENSIONS,
	VALID_TYPES,
} from "../../config/file-upload/file-upload.constants.ts";
import { FileUploadMiddleware } from "../middlewares/file-upload.middleware.ts";
import { FsStorageAdapter } from "../../config/storage/storage.adapter.ts";

export class FileUploadRoutes {
	static get routes(): Router {
		const router = Router();
		const middleware = [AuthMiddleware.validateJWT];

		// instancia de storage. le hace falta para saber dónde guardarlo y cómo crearlo
		const storage = new FsStorageAdapter();

		const uploadFile = new FileUploadService(
			UUID,
			VALID_TYPES,
			VALID_EXTENSIONS,
			storage,
		);

		const controller = new UploadFilesController(uploadFile);

		// con esta directiva le dicemos que use el middleware en TODAS las rutas que hayan.
		// el problema de esto es que en la ruta get, no debería haber este middleware porque
		// nunca habrá un archivo por lo que tengo que ir rúta por ruta dependiendo de si quiero
		// que lo haya o no
		// router.use(FileUploadMiddleware.containFiles);

		const containFilesMiddleware = FileUploadMiddleware.containFiles(); // Con paréntesis.
		// Ahora la variable guarda un middleware ya configurado con FILE_FIELD,
		// sin este paréntesis le pasarías a Express la factory, que tiene firma (field)
		// Express la llamaría con req como si fuera el field, nunca se llamaría a next(),
		// y la request se quedaría colgada hasta timeout. Sin error en consola.

		//quieres ser lo suficiente flexible como para poder poner cualquier path al que quieras subir algo
		// api/upload/sigle/<user|category|product>
		// api/upload/multiple/<user|category|product>
		// para que depende del tipo. lo qie hago es el :type

		// no tiene sentido la ruta getFiles (está en images el getImages)
		// router.get("/", ...middleware, controller.getFiles);
		router.post(
			"/single/:type",
			...middleware,
			containFilesMiddleware,
			controller.uploadFile,
		);
		router.post(
			"/multiple/:type",
			...middleware,
			containFilesMiddleware,
			controller.uploadFiles,
		);

		return router;
	}
}
