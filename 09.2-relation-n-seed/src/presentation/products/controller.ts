// este es como se manejan las rutas (products/routes.ts) es decir, qué se puede hacer en cada una

import type { Request, Response } from "express";
import { CustomError } from "../../domain/errors/custom.error.ts";
import { PaginationDTO } from "../../domain/dtos/shared/pagination.dto.ts";

export class ProductController {
	constructor() {}

	private handleError(error: unknown, resp: Response) {
		if (error instanceof CustomError) {
			return resp.status(error.statusCode).json({ error: error.message });
		}
	}

	// necesitas el arrow porque quieres que se mantenga el "this"
	createProduct = async (req: Request, resp: Response) => {
		return resp.json("create product");
	};

	getProducts = async (req: Request, resp: Response) => {
		// paginación
		const { page = 1, limit = 10 } = req.query; // los establezco/creo en la query

		const [error, paginationDto] = PaginationDTO.create(+page, +limit);
		if (!paginationDto) return resp.status(400).json({ error });

		return resp.json("get products");
	};
}
