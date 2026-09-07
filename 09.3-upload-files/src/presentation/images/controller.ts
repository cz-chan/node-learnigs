import type { Request, Response } from "express";
import type { ImageService } from "../services/image.service.ts";
import { handleError } from "../shared/handle-error.ts";

export class ImagesController {
	private readonly imageService: ImageService;

	constructor(imageService: ImageService) {
		this.imageService = imageService;
	}

	public getImage = async (
		// necesito estos tipos en la request para decirle a express que no son un "string[]", sino "string"
		req: Request<{ type: string; id: string }>,
		resp: Response,
	) => {
		// recojo los params de la imagen y por defecto le doy valor nulo aunqeu ese valor nulo aquí
		// es 'inútil' porque ya valido en el .service.ts qué no los sean y si los fueran, lanzara error
		const { type = "", id = "" } = req.params;

		// trycatch porque siempre puede haber algo que salga mal
		try {
			const path = await this.imageService.getImagePath({ type, id });

			// necesita pasar al sendFile la ruta absoluta ( /Users/{tu user}/{rutas con /}/uploads/...)
			// paro es justo lo que te devuelve el  resolveLocation en el .service (construye ese path)
			resp.sendFile(path);
		} catch (error) {
			handleError(error, resp);
		}
	};
}
