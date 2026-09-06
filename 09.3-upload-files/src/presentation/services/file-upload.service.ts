// import fs from "node:fs";
// import path from "node:path";
import { CustomError } from "../../domain/errors/custom.error.ts";
import { FileUploadEntity } from "../../domain/entities/file-upload.entity.ts";
import { UUID } from "../../config/uuid/uuid.adapter.ts";
import {
	FOLDER_SAVE_UPLOADED_FILES,
	type ValidExtensions,
	type ValidTypes,
} from "../../config/file-upload/file-upload.constants.ts";
import type { Storage } from "../../domain/interfaces/services/storage.interface.ts";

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

	// adapter para el fs y eliminar ataduras de node
	private readonly storage: Storage;

	constructor(
		uuid: typeof UUID,
		validTypes: readonly ValidTypes[],
		validExtensions: readonly ValidExtensions[],
		storage: Storage,
	) {
		this.uuid = uuid;
		this.validTypes = validTypes;
		this.validExtensions = validExtensions;
		this.storage = storage;
	}

	private isValidType(type: string): type is ValidTypes {
		return this.validTypes.includes(type as ValidTypes);
	}

	private isValidExtension(ext: string): ext is ValidExtensions {
		return this.validExtensions.includes(ext as ValidExtensions);
	}

	// verifica si donde se va a grabar el file/s existe
	// private checkFolder(folderPath: string) {
	// 	if (!fs.existsSync(folderPath)) {
	// 		fs.mkdirSync(folderPath, { recursive: true });
	// 	}
	// } -> lo quito ya que he hecho el storage.adpater.ts de node para eso

	public async uploadSingleFile(
		file: FileUploadEntity,
		type: string,
		// validExtensions: ValidExtensions[],
		folder: string = FOLDER_SAVE_UPLOADED_FILES, // el opcional siempre el último sino se hará obligatorio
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

			// sustituyo la dependencia de node por el storage:
			// const pathDestination = path.resolve(
			// 	// lugar donde se cre la carpeta
			// 	import.meta.dirname, // hace referencia al path donde se encuentra este import (este archivo)
			// 	"../../..", // cuantas carpetas tiene que ir hacia atrás
			// 	folder, //nombre del folder
			// 	type,
			// ); // te quedas con que el folder 'folder' está escrito en el root del proyecto
			const destination = this.storage.resolveLocation(folder, type);

			// aseguras qeu existe el location
			// this.checkFolder(pathDestination);
			await this.storage.ensureLocation(destination);

			// verificar la extensión

			// mueves el archivo que se ha subido allá donde le digas con mv
			// const fileName = `my-image.${fileExtension}`; -> NOMBRE DEL ARCHIVO GENÉRICO
			const fileName = `${this.uuid.v4()}.${fileExtension}`;
			// await file.move(`${pathDestination}/${fileName}`);
			await file.move(this.storage.resolveLocation(destination, fileName)); // nueva forma

			return { fileName };
		} catch (error) {
			console.log(`${error}`);

			throw error;
			// throw CustomError.internalServer("Error uploading file");
			// con esto no puedo leer el error del invalid extension
		}
	}

	public async uploadMultipleFile(
		files: FileUploadEntity[],
		type: string,
		folder: string = FOLDER_SAVE_UPLOADED_FILES,
		// validExtensions: ValidExtensions[], // no es necesario, al igual que en el single porque
		// lo estás validando con las isValidExtension privadas atanto ext como type
	) {
		// no haría falta repetir el código proqeu un uploadMultipleFile es hacer
		// el método uploadSingleFile cada vez que venga un file dentro del array

		const filesName = await Promise.all(
			// arreglo de promesas que hasta que no se resuelven todas no continua
			files.map((file) => this.uploadSingleFile(file, type, folder)),
		);

		return filesName;
	}
}
