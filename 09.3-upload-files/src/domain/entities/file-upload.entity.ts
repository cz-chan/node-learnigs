import fileUpload from "express-fileupload";
import { CustomError } from "../errors/custom.error.ts";

// entidad que me dice qué forma y elementos necesito que tenga un file cuando se va a subir
export class FileUploadEntity {
	public readonly name: string;
	public readonly mimetype: string; // https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/MIME_types
	public readonly size: number; // por si quieres decirle qué tamaño como mucho puedes subir
	public readonly mv: (destination: string) => Promise<void>;

	constructor(
		name: string,
		mimetype: string,
		size: number,
		mv: (destination: string) => Promise<void>,
	) {
		this.name = name;
		this.mimetype = mimetype;
		this.size = size;
		this.mv = mv;
	}

	static fromObj(options: { [key: string]: any }) {
		const { name, mimetype, size, mv } = options;

		if (!name) {
			throw CustomError.badRequest("Missing name");
		}
		if (!mimetype) {
			throw CustomError.badRequest("Missing mimetype");
		}
		if (!size) {
			throw CustomError.badRequest("Missing size");
		}
		if (!mv) {
			throw CustomError.badRequest("Missing muve function");
		}

		return new FileUploadEntity(name, mimetype, size, mv);
	}
}
