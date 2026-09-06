import { raw, type Request, type Response } from "express";
import { CustomError } from "../../domain/errors/custom.error.ts";
import type { FileUploadService } from "../services/file-upload.service.ts";
import { FileUploadAdapter } from "../../config/file-upload/file-upload.adapter.ts";
import { handleError } from "../shared/handle-error.ts";

export class UploadFilesController {
	private readonly fileUploadService: FileUploadService;

	constructor(fileUploadService: FileUploadService) {
		this.fileUploadService = fileUploadService;
	}

	// he creado la función a parte en presentation/shared/handle-error.ts para reutilizarla
	// private handleError = (error: unknown, resp: Response) => {
	// 	if (error instanceof CustomError)
	// 		return resp.status(error.statusCode).json({ error: error.message });

	// 	console.log(`${error}`); // esto tendría que ir a winston o a un logger
	// 	return resp.status(500).json({ error: "Internal server error" });
	// };

	public getFiles = async (req: Request, resp: Response) => {
		return resp.json("get files");
	};

	public uploadFile = async (
		req: Request<{ type: string }>,
		resp: Response,
	) => {
		try {
			// cojo el file que me trae el usuario en la request
			const file = await FileUploadAdapter.single(req.files);

			// este files va al middleware (gracias a los throw del file-upload.adapter.ts)
			// if (!file) {
			// 	return resp.status(400).json({ error: "No files were selected" });
			// }

			const myFile = await this.fileUploadService.uploadSingleFile(
				file,
				req.params.type,
			);

			// respondo con el nombre del archivo aunqe no haría falta pero para que el usuario
			// vea que se ha compleyado con éxito

			resp.json(myFile);
			// console.log({ body: req.body });
		} catch (error) {
			// al no ser un método de la calse y ser función externa, el this. no hace falta
			// this.handleError(error, resp);
			handleError(error, resp);
		}
	};

	public uploadFiles = async (
		req: Request<{ type: string }>,
		resp: Response,
	) => {
		try {
			const files = await FileUploadAdapter.multiple(req.files);

			// este files va al middleware (gracias a los throw del file-upload.adapter.ts)
			// if (!file) {
			// 	return resp.status(400).json({ error: "No files were selected" });
			// }

			const myFiles = await this.fileUploadService.uploadMultipleFile(
				files,
				req.params.type,
			);

			// respondo con el nombre del archivo aunqe no haría falta pero para que el usuario
			// vea que se ha compleyado con éxito

			resp.json(myFiles);
			// console.log({ body: req.body });
		} catch (error) {
			handleError(error, resp);
			// this.handleError(error, resp);
		}
	};
}
