// esta es la entidad, lo que dice a mi app qué es lo que tiene que devolver cuando se hace un file upload
// es el contrato de forma que no se puede romper porque todo está construido alrededor de ella

import { CustomError } from "../errors/custom.error.ts";

// entidad que me dice qué forma y elementos necesito que tenga un file cuando se va a subir
export class FileUploadEntity {
	// solo necesito estos cuatro por ahora pero hay un encoding, data, md5, tempFilePath...
	public readonly name: string;
	public readonly mimetype: string; // https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/MIME_types
	public readonly size: number; // por si quieres decirle qué tamaño como mucho puedes subir
	public readonly move: (destination: string) => Promise<void>; // la entidad declara que se puede
	// mover un archivo pero no sabe el cómo , es quien construye la entidad (file-upload.adapter) el que le
	// pasa el como en mi caso (y es mala práctica) le digo que me cree un directorio en el root del
	// proyecto pero lo ideal sería crearlo externo a este y ajeno a cualquier db que tengas elementos
	// de tu app que puedan verse corrompidos por agentes externos -> los archivos que alguien sube
	// pueden ser malware

	constructor(
		name: string,
		mimetype: string,
		size: number,
		move: (destination: string) => Promise<void>,
	) {
		this.name = name;
		this.mimetype = mimetype;
		this.size = size;
		// en express-fileupload es mv pero creo que se entiende mejor move y tengo que
		// traducirlo de move a mv cuando lo voy a usar (en el adapter:
		// -> move: (destination: string) => file.mv(destination))
		this.move = move;
	}

	static fromObj(options: { [key: string]: any }) {
		const { name, mimetype, size, move } = options;

		if (!name) {
			throw CustomError.badRequest("Missing name");
		}
		if (!mimetype) {
			throw CustomError.badRequest("Missing mimetype");
		}
		if (size === undefined) {
			throw CustomError.badRequest("Missing size");
		}
		if (size <= 0) throw CustomError.badRequest("The file is empty");
		if (typeof move !== "function") {
			throw CustomError.badRequest("move must be a function");
		}

		return new FileUploadEntity(name, mimetype, size, move);
	}
}
