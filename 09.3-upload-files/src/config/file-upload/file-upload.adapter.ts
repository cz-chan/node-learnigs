// adapter para usa únicamente aquí el express-fileupload y
import type { RequestHandler } from "express";
import fileUpload, { type UploadedFile } from "express-fileupload";
import { FileUploadEntity } from "../../domain/entities/file-upload.entity.ts";
import { CustomError } from "../../domain/errors/custom.error.ts";
import { FILE_FIELD } from "./file-upload.constants.ts";

// tamaño del file que quiero subir
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 megas * 1024 bytes

export class FileUploadAdapter {
	// con esto quito la dependencia de fileUpload del service del root y como es un middleware
	// necesito crear el método y es un método porque necesita las options para devolver algo
	// distinto dependiendo de qué se le envie
	static middleware(options?: fileUpload.Options): RequestHandler {
		return fileUpload({
			// properties customs que quiero pasarle de manera predeterminada
			limits: {
				fileSize: MAX_FILE_SIZE, // tamaño máximo del file
			},
			abortOnLimit: true, //si supera el límite corta la request para que no sea archivo corrupto
			useTempFiles: false,
			...options, // va al final para que quien la llame pueda sobrescribir los defaults.
		});
	}

	// static porque no guarda estado, no necesitas una instancia nueva que crear
	static async single(
		files: fileUpload.FileArray | undefined | null, // los tipos me los dice express
		// es el nombre del campo que tiene que pasar el usuario que contiene el file.
		// Es como el "name", "password"... y ahí le añades el valor, pero este es el nombre del campo
		field = FILE_FIELD,
	) {
		/**
		 * en este punto no puedes usar el return undeifined porque como esto se usa en el
		 * adapter, todas las validaciones que lleven a un undefined y no a que salte
		 * un error (throw CustomError), en el controller dará error ya que estamos diciendo
		 * que puede ser undefined.
		 *
		 * Necesitas capturar el error concreto en cada una de las excepciones para
		 * poder abstraer al middleware si viene un file y además con el nombre file y
		 * evitar repetir ese código tanto en el uploadFile como en el uploadFiles del controller
		 */

		// cuando alguien sube un archivo puede venir o no venir, venir en null o llamarse pero no tener nada

		// cubre undefined y null -> Tiene que ir primero, porque la línea siguiente hace
		// Object.keys(files) y eso con null lanza excepción.
		// if (!files) return undefined;
		if (!files) throw CustomError.badRequest("No file were selected");

		// if (Object.keys(files).length === 0) return undefined; // cubre {} -> el objeto existe pero está vacío
		if (Object.keys(files).length === 0)
			throw CustomError.badRequest("Must be select a file");

		// busca la clave "file" y si el formulario mandó el campo con otro nombre es undefined
		const file = files[field] as UploadedFile;
		// if (!file) return undefined;
		if (!file) throw CustomError.badRequest("The field name must be 'file'");

		return FileUploadEntity.fromObj({
			name: file.name,
			mimetype: file.mimetype,
			size: file.size,
			move: (destination: string) => file.mv(destination),
			// en la librería es mv porq lo que tengo que traducirlo a mv aquí
		});
	}

	static async multiple(
		files: fileUpload.FileArray | undefined | null,
		field = FILE_FIELD,
	) {
		if (!files) throw CustomError.badRequest("No files were selected");

		if (Object.keys(files).length === 0)
			throw CustomError.badRequest("Must be select more than a single file");

		const someFiles = files[field] as UploadedFile[];

		if (!someFiles)
			throw CustomError.badRequest("The filed name must be 'file'");

		/*
			es la misma dinámica que el sigle pero al ser múltiple, necesitas
			hacer la desestructuración del array por cada uno de los files
			que llega
		*/
		return someFiles.map((file) =>
			FileUploadEntity.fromObj({
				name: file.name,
				mimetype: file.mimetype,
				size: file.size,
				move: (destination: string) => file.mv(destination),
			}),
		);
	}
}
