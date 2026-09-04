import fs from "node:fs";
import path from "node:path";
import { CustomError } from "../../domain/errors/custom.error.ts";
import { FileUploadEntity } from "../../domain/entities/file-upload.entity.ts";

export class FileUploadService {
	constructor() {}

	// verifica si donde se va a grabar el file/s existe
	private checkFolder(folderPath: string) {
		if (!fs.existsSync(folderPath)) {
			fs.mkdirSync(folderPath, { recursive: true });
		}
	}

	public async uploadSingleFile(
		file: FileUploadEntity,
		folder: string = "uploads",
		validExtensions: string[] = ["png", "jpg", "jpeg", "webp", "gif", "avif"],
	) {
		try {
			// coges la extensión del mimetipe console.log(mimetype) -> 'image/jpeg'
			const fileExtension = file.mimetype.split("/").at(1);

			const pathDestination = path.resolve(
				// lugar donde se cre la carpeta
				import.meta.dirname, // hace referencia al path donde se encuentra este import (este archivo)
				"../../..", // cuantas carpetas tiene que ir hacia atrás
				folder, //nombre del folder
			); // te quedas con que el folder 'folder' está escrito en el root del proyecto

			this.checkFolder(pathDestination);

			// verificar la extensión

			// mueves el archivo que se ha subido allá donde le digas con mv
			const fileName = `my-image.${fileExtension}`;
			await file.move(`${pathDestination}/${fileName}`);

			return { fileName };
		} catch (error) {
			console.log(`${error}`);

			throw CustomError.internalServer("Error uploading file");
		}
	}

	public async uploadMultipleFile(
		file: any[],
		folder: string = "uploads",
		validExtensions: string[] = ["png", "jpg", "jpeg", "webp", "gif", "avif"],
	) {}
}
