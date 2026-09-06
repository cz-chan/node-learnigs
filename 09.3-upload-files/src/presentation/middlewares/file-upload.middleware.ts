// un middleware es una función que se coloca en medio de 2 elementos
// para que se ejecute antes que el segundo y siempre recibe; req, resp y el next.

import type { NextFunction, Request, RequestHandler, Response } from "express";
import { FILE_FIELD } from "../../config/file-upload/file-upload.constants.ts";

// Este último es apra decirle que cuando acabe de ejecutar su código pueda continuar
export class FileUploadMiddleware {
	/**
	 * el problema de esta primera forma es que no tengo forma de pasarle al middleware la
	 * constante del nombre del field. Se quedaría como una dependencia oculta y además
	 * hardcodeada, porque Express tiene como firma  req, resp y next en el middleware.
	 *
	 * Para solucinarlos, pasas como parámetro el field que traes de las .constants.ts y lo
	 * que devuelves es la RequestHandler que es una función de flecha con la firma que express
	 * espera. Aquí los tipos de Reques, Response y NextFunction no son necesarios proque ya
	 * la RequestHandler la infiere pero los dejo por motivos de entendimiento
	 */
	// static containFiles(req: Request, resp: Response, next: NextFunction) {
	// 	const field = "file"; // es el nombre del campo que contiene el file
	// 	if (
	// 		!req.files ||
	// 		Object.keys(req.files).length === 0 ||
	// 		!req.files[field]
	// 	) {
	// 		return resp.status(400).json({ error: "No files were selected!" });
	// 	}

	// 	// el "file" (en singular) es como le estás obligando a que se llame el archivo.
	// 	// Si no se llama file, dará un error

	// 	// no es necesario ⬇️ porque tengo el FileUploadAdapter
	// 	// if (!Array.isArray(req.files.file)) {
	// 	// 	req.files.file = [req.files.file!];
	// 	// } else {
	// 	// 	req.body.files = req.files.file;
	// 	// }

	// 	next();
	// }

	static containFiles(field = FILE_FIELD): RequestHandler {
		return (req: Request, resp: Response, next: NextFunction) => {
			if (
				!req.files ||
				Object.keys(req.files).length === 0 ||
				!req.files[field]
			) {
				return resp.status(400).json({ error: "No files were selected!" });
			}

			next();
		};
	}
}
