// adapter para usa únicamente aquí el express-fileupload y
import type { RequestHandler } from "express";
import fileUpload, { type UploadedFile } from "express-fileupload";
import { FileUploadEntity } from "../../domain/entities/file-upload.entity.ts";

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

	// static porque no guarda estado, no necesitas una instancia
	static async single(
		files: fileUpload.FileArray | undefined | null, // los tipos me los dice express
		field = "file",
	) {
		// cuando alguien sube un archivo puede venir o no venir, venir en null o llamarse pero no tener nada

		// cubre undefined y null -> Tiene que ir primero, porque la línea siguiente hace
		// Object.keys(files) y eso con null lanza excepción.
		if (!files) return undefined;

		if (Object.keys(files).length === 0) return undefined; // cubre {} -> el objeto existe pero está vacío

		// busca la clave "file" y si el formulario mandó el campo con otro nombre es undefined
		const file = files[field] as UploadedFile;
		if (!file) return undefined;

		return FileUploadEntity.fromObj({
			name: file.name,
			mimetype: file.mimetype,
			size: file.size,
			move: (destination: string) => file.mv(destination),
			// en la librería es mv porq lo que tengo que traducirlo a mv aquí
		});
	}

	// public async multiple() {}
}
