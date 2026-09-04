import { Router } from "express";
import { AuthMiddleware } from "../middlewares/auth.middleware.ts";
import { UploadFilesController } from "./controller.ts";
import { FileUploadService } from "../services/file-upload.service.ts";
import { UUID } from "../../config/uuid/uuid.adapter.ts";
import {
	VALID_EXTENSIONS,
	VALID_TYPES,
} from "../../config/file-upload/file-upload.constants.ts";

export class FileUploadRoutes {
	static get routes(): Router {
		const router = Router();
		const middleware = [AuthMiddleware.validateJWT];

		const uploadFile = new FileUploadService(
			UUID,
			VALID_TYPES,
			VALID_EXTENSIONS,
		);

		const controller = new UploadFilesController(uploadFile);

		//quieres ser lo suficiente flexible como para poder poner cualquier path al que quieras subir algo
		// api/upload/sigle/<user|category|product>
		// api/upload/multiple/<user|category|product>
		// para que depende del tipo. lo qie hago es el :type
		router.get("/", ...middleware, controller.getFiles);
		router.post("/single/:type", ...middleware, controller.uploadFile);
		router.post("/multiple/:type", ...middleware, controller.uploadFiles);

		return router;
	}
}
