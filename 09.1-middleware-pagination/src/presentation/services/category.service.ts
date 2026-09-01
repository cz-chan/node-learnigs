import { CategoryModel } from "../../data/mongodb/models/category.model.ts";
import { CreateCategoryDTO } from "../../domain/dtos/category/create-category.dto.ts";
import type { UserEntity } from "../../domain/entities/user.entity.ts";
import { CustomError } from "../../domain/errors/custom.error.ts";

export interface CategoryOptions {
	// el schema de la opciones de la categoría debe ser igual a lo qeu devuelve la categoría
	id: string;
	name: string;
	available: boolean;
}

export class CategoryServices {
	//DY
	constructor() {}

	public async createCategory(
		createCategoryDto: CreateCategoryDTO,
		user: UserEntity,
	) {
		const categoryExist = await CategoryModel.findOne({
			name: createCategoryDto.name,
		});

		if (categoryExist) throw CustomError.badRequest("Category already exists");

		// trycatch porquye vas a impactar a la db y necesitas saber si algo sale mal o no
		try {
			const category = new CategoryModel({
				...createCategoryDto,
				user: user.id,
			});

			await category.save();

			// retornas aquello que necesitas ver
			return {
				id: category.id,
				name: category.name,
				available: category.available,
			};
		} catch (error) {
			// estos errores no puedes dárselos a los usuarios, necesitas consumirlos tu mismo
			console.log({ error }); // uso de winston
			throw CustomError.internalServer("Internal server error with category.");
		}
	}

	public async getCategories(): Promise<CategoryOptions[] | null> {
		// interacción con DB === trycatch
		try {
			const categories = await CategoryModel.find();

			// no devuelve nada ya que siempre es [] aunque esté vacio, la validación es con .length
			// if (!categories) throw CustomError.badRequest("Any category here");
			if (categories.length === 0)
				throw CustomError.badRequest("Any category here");
			return categories.map((category) => {
				const { id, name, available } = category;
				return {
					id,
					name,
					available,
				};
			});
		} catch (error) {
			throw CustomError.internalServer("Internal Server Error");
		}
	}
}
