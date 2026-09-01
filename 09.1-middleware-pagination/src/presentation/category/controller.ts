// es la misma idea que el controller del auth, son menejadores de rutas

import type { Request, Response } from "express";
import { CustomError } from "../../domain/errors/custom.error.ts";
import { CreateCategoryDTO } from "../../domain/dtos/category/create-category.dto.ts";
import type { AuthLocals } from "../middlewares/auth.middleware.ts";
import type { CategoryServices } from "../services/category.service.ts";

export class CategoryController {
	// privado porque SOLO esta clase necesita leerlo
	private readonly categoryService: CategoryServices;

	//DI
	constructor(categoryService: CategoryServices) {
		this.categoryService = categoryService;
	}

	private handleError = (error: unknown, resp: Response) => {
		if (error instanceof CustomError)
			return resp.status(error.statusCode).json({ error: error.message });

		console.log(`${error}`); // esto tendría que ir a winston o a un logger
		return resp.status(500).json({ error: "Internal server error" });
	};

	// con Express v5 necesito tipar el el tipo de Response con tipo de locals que se recibe
	createCategory = async (req: Request, resp: Response<any, AuthLocals>) => {
		// no va el new para crearlo (no se puede instanciar) porque es un método estático
		const [error, createCategoryDto] = CreateCategoryDTO.create(req.body);

		if (!createCategoryDto) return resp.status(400).json({ error });

		// resp.json(createCategoryDto);
		// resp.json(resp.locals.user.toPublic()); // AQUÍ ES DONDE ESTÁ EL USUARIO COMPLETO (SIN PASS)

		try {
			// en express v5 sí se puede hacer el async
			const cat = await this.categoryService.createCategory(
				createCategoryDto,
				// resp.locals.user.toPublic(), // no puedo el toPublic() porque la firma del tipo user tiene tb el pass
				resp.locals.user,
			);

			resp.status(201).json(cat);
		} catch (error) {
			this.handleError(error, resp);
		}
	};

	// con Express v5 necesito tipar el el tipo de Response con tipo de locals que se recibe
	getCategories = async (req: Request, resp: Response<any, AuthLocals>) => {
		try {
			const categories = await this.categoryService.getCategories();

			resp.json(categories);
		} catch (error) {
			this.handleError(error, resp);
		}
	};
}
