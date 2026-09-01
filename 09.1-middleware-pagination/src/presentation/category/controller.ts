// es la misma idea que el controller del auth, son menejadores de rutas

import type { Request, Response } from "express";
import { CustomError } from "../../domain/errors/custom.error.ts";
import { CreateCategoryDTO } from "../../domain/dtos/category/create-category.dto.ts";

export class CategoryController {
	//DI
	constructor() {}

	private handleError = (error: unknown, resp: Response) => {
		if (error instanceof CustomError)
			return resp.status(error.statusCode).json({ error: error.message });

		console.log(`${error}`); // esto tendría que ir a winston o a un logger
		return resp.status(500).json({ error: "Internal server error" });
	};

	createCategory = async (req: Request, resp: Response) => {
		// no va el new para crearlo (no se puede instanciar) porque es un método estático
		const [error, createCategoryDto] = CreateCategoryDTO.create(req.body);

		if (!createCategoryDto) return resp.status(400).json({ error });

		resp.json(createCategoryDto);
	};
	getCategories = async (req: Request, resp: Response) => {
		resp.json("Get categories");
	};
}
