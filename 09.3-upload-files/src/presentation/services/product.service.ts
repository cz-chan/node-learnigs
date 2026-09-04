import type { CreateCategoryDTO } from "../../domain/dtos/category/create-category.dto.ts";
import type { PaginationDTO } from "../../domain/dtos/shared/pagination.dto.ts";
import type { PaginatedResponse } from "../../domain/interfaces/pagination/paginated-response.interface.ts";
import type { ProductResponse } from "../../domain/interfaces/services/product-response.interface.ts";

import { ProductModel } from "../../data/mongodb/models/product.model.ts";
import { CustomError } from "../../domain/errors/custom.error.ts";

export class ProductService {
	// constructor(){}

	// el usuario y la categoría ya vienen en el CreateCateDTO y no hace
	// falta pasarlos como en el CategoryService
	public async createProduct(createProductDto: CreateCategoryDTO) {
		const isProductExist = await ProductModel.findOne({
			name: createProductDto.name,
		});

		if (isProductExist)
			throw CustomError.badRequest(
				`This product "${createProductDto.name} already exist"`,
			);

		// trycatch porque estás trabajando con la db y pueden haber errores
		try {
			const product = new ProductModel(createProductDto);
			await product.save();

			return product;
		} catch (error) {
			throw CustomError.internalServer(`${error}`);
		}
	}

	public async getProducts(
		paginationDto: PaginationDTO,
	): Promise<PaginatedResponse<ProductResponse> | CustomError> {
		// uso un ProductResponse como interface porque no he creado la ProductEntity
		/*
		No puedes tipar esto como Promise<PaginatedResponse<ProductResponse> | CustomError>
		tal y como está ahora. ProductResponse describe el objeto plano que quieres
		DEVOLVER, pero ProductModel.find() te da documentos de mongoose con el tipo
		inferido del schema, y no encajan:

		- el schema tiene "available", la interfaz pide "isAvailable" -> propiedad inexistente ✅
		- user y category son Types.ObjectId (no hay populate), la interfaz pide string ❓
		- description es opcional en el schema (string | null | undefined) y en la
		  interfaz es obligatorio (string | null) ✅

		El CategoryService sí puede tiparlo porque hace
		categories.map((c) => CategoryEntity.fromObj(c)): ahí el documento de Mongo
		se convierte en objeto plano y por eso encaja con CategoryEntity.

		Aquí no hay ProductEntity (a propósito, ver product.entity.ts), así que si
		quieres el tipo tienes que mapear a mano antes del return:

			data: products.map((p) => ({
				name: p.name,
				isAvailable: p.available,
				price: p.price,
				description: p.description ?? null,
				user: p.user?.toString() ?? null,
				category: p.category?.toString() ?? null,
			}))

		Sin ese map, el tipo se queda inferido y ProductResponse no se usa.
		*/
		const { page, limit } = paginationDto;

		try {
			const [total, products] = await Promise.all([
				ProductModel.countDocuments(),
				ProductModel.find()
					.skip((page - 1) * limit)
					.limit(limit)
					/*
					con el populate puedes referenciar documentos de otras colecciones, lo 
					que hace es crear una query extra por detrás cuando encuentra ese id
					de otra colección, va a esa colección y te trae aquello que haya sobre ella
					o lo que le hayas dicho que te traiga en el .set("toJSON") del schema de ese obj
					https://mongoosejs.com/docs/populate.html#population

					en este caso, al hacer un getProduct (GET al /api/products) lo que 
					buscas que te devuelva es el proprio producto primero, después qué usuario
					ha creado el producto (con las distintas propiedades que le has pedido
					que te muestre en el .set("toJSON", {...}) ) y después, el de la categoría,
					que a su vez tiene una relación con el User.

					Si en esta categoría solo quieres que te devuelva el id del que creó la categoría, 
					con usar símplemente: 
						.populate(["user", "category"]) te bastaría porque te muestra el objeto user y 
						el objeto category pero en este último, solo el id del user.

						Si tb quieres desestructurar el user del category, necesitas decirle además que 
						el populete del path user, es decir:
						.populate(["user", {path: "category", populate: {path: user}}])
					*/
					.populate([
						"user",
						{
							path: "category",
							populate: { path: "user" },
						},
					]),
			]);

			if (total === 0)
				throw CustomError.notFound("There are no categories created yet");

			// Math.ceil porque 21 registros con limit 10 son 3 páginas, no 2.1
			const totalPages = Math.ceil(total / limit);

			if (page > totalPages)
				throw CustomError.badRequest(
					`Page ${page} does not exist. There are ${total} products, 
					so with a limit of ${limit} the last page is ${totalPages}`,
				);

			return {
				page: page,
				limit: limit,
				total: total,
				prev:
					page - 1 > 0 ? `/api/products?page=${page - 1}&limit=${limit}` : null,
				next:
					page < totalPages
						? `/api/products?page=${page + 1}&limit=${limit}`
						: null,

				data: products.map((product) => ({
					name: product.name,
					isAvailable: product.isAvailable,
					price: product.price,
					description: product.description ?? null,
					user: product.user?.toJSON() ?? null,
					category: product.category?.toJSON() ?? null,
				})),
			};
		} catch (error) {
			if (error instanceof CustomError) throw error; // los tuyos pasan tal cual
			console.log({ error });
			throw CustomError.internalServer("Internal Server Error");
		}
	}
}
