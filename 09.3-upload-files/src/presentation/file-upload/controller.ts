import type { Request, Response } from "express";
import { CustomError } from "../../domain/errors/custom.error.ts";
import type { FileUploadService } from "../services/file-upload.service.ts";
import { FileUploadAdapter } from "../../config/file-upload/file-upload.adapter.ts";

export class UploadFilesController {
	private readonly fileUploadService: FileUploadService;

	constructor(fileUploadService: FileUploadService) {
		this.fileUploadService = fileUploadService;
	}

	private handleError = (error: unknown, resp: Response) => {
		if (error instanceof CustomError)
			return resp.status(error.statusCode).json({ error: error.message });

		console.log(`${error}`); // esto tendría que ir a winston o a un logger
		return resp.status(500).json({ error: "Internal server error" });
	};

	public getFiles = async (req: Request, resp: Response) => {
		return resp.json("get files");
	};
	public uploadFile = async (req: Request, resp: Response) => {
		// te aseguras de que siempre viene un file
		// if (!req.files || Object.keys(req.files).length === 0) {
		// 	return resp.status(400).json({ error: "No files were selected" });
		// } -> ya no hace flata porque he construido el adapter y es lo que hace el single

		try {
			// cojo el file que me trae el usuario en la request
			const file = await FileUploadAdapter.single(req.files);

			if (!file) {
				return resp.status(400).json({ error: "No files were selected" });
			}

			// creo el file dentro de la ruta (o donde fuera) que le haya dicho en el .servive.te
			const myFile = await this.fileUploadService.uploadSingleFile(file);

			// respondo con el nombre del archivo aunqe no haría falta pero para que el usuario
			// vea que se ha compleyado con éxito
			resp.json(myFile);
		} catch (error) {
			this.handleError(error, resp);
		}
	};
	public uploadFiles = async (req: Request, resp: Response) => {
		return resp.json("Upload Multiple Files");
	};
}
