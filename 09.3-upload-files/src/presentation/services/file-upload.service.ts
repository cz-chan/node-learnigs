import fs from "node:fs";
import path from "node:path";
import { CustomError } from "../../domain/errors/custom.error.ts";
import { FileUploadEntity } from "../../domain/entities/file-upload.entity.ts";
import { UUID } from "../../config/uuid/uuid.adapter.ts";
import type {
	ValidExtensions,
	ValidTypes,
} from "../../config/file-upload/file-upload.constants.ts";

export class FileUploadService {
	private readonly uuid: typeof UUID;
	/**
	 * necesito poner readonly tb en los tipos y en el constructor
	 * porque al ser constantes enums "tipadas" como 'as const', typescript
	 * lo rechaza porque un ValidTypes[] permitiría push/splice sobre algo
	 * declarado inmutable
	 *
	 * Dos conceptos distintos del readonly aquí:
	 * 	1. private readonly validTypes → no puedes reasignar el campo
	 * 	-> this.validTypes = otro -> prohibido
	 * 	2.  readonly ValidTypes[] → no puedes mutar el array
	 * 	-> no puedes hacer .push/.pop ...
	 */
	private readonly validTypes: readonly ValidTypes[];
	private readonly validExtensions: readonly ValidExtensions[];

	constructor(
		uuid: typeof UUID,
		validTypes: readonly ValidTypes[],
		validExtensions: readonly ValidExtensions[],
	) {
		this.uuid = uuid;
		this.validTypes = validTypes;
		this.validExtensions = validExtensions;
	}

	private isValidType(type: string): type is ValidTypes {
		return this.validTypes.includes(type as ValidTypes);
	}

	private isValidExtension(ext: string): ext is ValidExtensions {
		return this.validExtensions.includes(ext as ValidExtensions);
	}

	// verifica si donde se va a grabar el file/s existe
	private checkFolder(folderPath: string) {
		if (!fs.existsSync(folderPath)) {
			fs.mkdirSync(folderPath, { recursive: true });
		}
	}

	public async uploadSingleFile(
		file: FileUploadEntity,
		type: string,
		folder: string = "uploads",
	) {
		try {
			// validación del tipo de type
			if (!this.isValidType(type)) {
				throw CustomError.badRequest(
					`Invalid type: ${type}, valid ones: ${this.validTypes}`,
				);
			}

			// coges la extensión del mimetipe console.log(mimetype) -> 'image/jpeg'
			const fileExtension = file.mimetype.split("/").at(1) ?? "";

			// verificación de la extensión
			if (!this.isValidExtension(fileExtension)) {
				throw CustomError.badRequest(
					`Invalid extension: ${fileExtension}, valid ones: ${this.validExtensions}`,
				);
			}

			const pathDestination = path.resolve(
				// lugar donde se cre la carpeta
				import.meta.dirname, // hace referencia al path donde se encuentra este import (este archivo)
				"../../..", // cuantas carpetas tiene que ir hacia atrás
				folder, //nombre del folder
				type,
			); // te quedas con que el folder 'folder' está escrito en el root del proyecto

			this.checkFolder(pathDestination);

			// verificar la extensión

			// mueves el archivo que se ha subido allá donde le digas con mv
			// const fileName = `my-image.${fileExtension}`; -> NOMBRE DEL ARCHIVO GENÉRICO
			const fileName = `${this.uuid.v4()}.${fileExtension}`;
			await file.move(`${pathDestination}/${fileName}`);

			return { fileName };
		} catch (error) {
			console.log(`${error}`);

			throw error;
			// throw CustomError.internalServer("Error uploading file");
			// con esto no puedo leer el error del invalid extension
		}
	}

	public async uploadMultipleFile(
		file: any[],
		folder: string = "uploads",
		validExtensions: ValidExtensions[],
	) {}
}
