import { CategoryModel } from "../../data/mongodb/models/category.model.ts";
import { CreateCategoryDTO } from "../../domain/dtos/category/create-category.dto.ts";
import type { PaginationDTO } from "../../domain/dtos/shared/pagination.dto.ts";
import { CategoryEntity } from "../../domain/entities/category.entity.ts";
import type { UserEntity } from "../../domain/entities/user.entity.ts";
import { CustomError } from "../../domain/errors/custom.error.ts";
import type { PaginatedResponse } from "../../domain/interfaces/pagination/paginated-response.interface.ts";

export class CategoryServices {
	/*
	el paginationDTO no es necesario pasarlo como dependencia porque routes.ts 
	se ejecuta una sola vez. Ahí no hay request, no hay ?page=2, no hay nada que pasarle. 
	Si crearas un PaginationDTO ahí, sería el mismo objeto congelado para todas las 
	peticiones de todos los usuarios durante toda la vida del proceso

	La regla: el constructor es para dependencias de vida de app (modelos, adapters,
	otros services, config). Los parámetros de método son para datos de vida de 
	request (los DTOs, el user).

	Al igual que el createCategoryDTO no lo estoy pasando por parámetro sino como 
	dependencia.

	el campo "private readonly paginationDto" nunca se lee en la clase — getCategories 
	usa el parámetro, no "this.paginationDto". Eso ya te confirmaba que no era una dependencia
	al igual que en el createCategoryDTO tp se usa el "this."
	*/
	// private readonly paginationDto: PaginationDTO;

	// DY
	// constructor(paginationDto: PaginationDTO) {
	// 	this.paginationDto = paginationDto;
	// }

	public async createCategory(
		/**
		 * para crear una categoría el propio CreateCategoryDTO debería recibir el id
		 * del usuario y no como argumentos separados. La seguridad parte en el modelo de
		 * crear categorías con el el servicio. Es decir, en el CreateCategoryDTO solo
		 * recibe el name y el available, tb debería estar el user_id para validar que alguien
		 * con id válido puede hacer eso.
		 */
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
				available: category.isAvailable,
			};
		} catch (error) {
			// estos errores no puedes dárselos a los usuarios, necesitas consumirlos tu mismo
			console.log({ error }); // uso de winston
			throw CustomError.internalServer("Internal server error with category.");
		}
	}

	public async getCategories(
		/*
		la paginación no es opcional porque por defecto vas a mostrar 10 
		por página siempre a no ser que el usuario manualmente te lo cambie
		*/
		paginationDto: PaginationDTO,
	): Promise<PaginatedResponse<CategoryEntity> | CustomError> {
		// interacción con DB === trycatch

		// el page y limit ya vienen validadasa del PaginationDto
		const { page, limit } = paginationDto;

		try {
			/*
			forma de hacer los 2 awaits de manera simultanea (los argumentos 
			están en orden con forma a lo que tien que hacer en el await)
			así evitas que una sea bloqueante de la otra y todo se hace más rápido
			*/
			const [total, categories] = await Promise.all([
				CategoryModel.countDocuments(),
				CategoryModel.find()
					.skip((page - 1) * limit)
					.limit(limit),
			]);

			// necesitas el total para saber SI HAY categorías y CUÁNTAS páginas pueden existir con ese límite
			// const total = await CategoryModel.countDocuments();

			// find() SIEMPRE devuelve [] aunque esté vacío, así que !categories nunca es true
			// y un [] vacío aquí ya no significa "error": lo has validado arriba con el total
			// const categories = await CategoryModel.find()
			// 	.skip((page - 1) * limit)
			// 	.limit(limit); // trae la cantidad de registros
			/*
			el .skip() es la forma con la que puedes hacer la paginación
			este skip lo que hace es decirle a la find de la categoría QUÉ CANTIDAD
			DE REGISTROS NECESITAS SALTARTE

			El skip empieza en el 0 que es sinónimo de la página 1 (como en arrays)
			y el límite es la cantidad de registros que quieres ver (en este caso saltar)

			Por lo que un .skip( 'page=1' * 'limit=10') sería haber saltado lso primeros
			10 resultados, que sería lo mismo que estar en la página 2 porque has seteado que 
			el límite para ti son 10 por página (está por defecto)

			la página 1 sería .skip('page=1'-1=0 * 'limit=10') = 0, es decir, no saltas nada.
			la página 2 sería con el page = 1, la página 3 sería con page = 2 (parecido a los arrays)
			*/

			if (total === 0)
				throw CustomError.notFound("There are no categories created yet");

			// Math.ceil porque 21 registros con limit 10 son 3 páginas, no 2.1
			const totalPages = Math.ceil(total / limit);

			if (page > totalPages)
				throw CustomError.badRequest(
					`Page ${page} does not exist. There are ${total} categories, so with a limit of ${limit} the last page is ${totalPages}`,
				);

			return {
				/*
				es común en las APIs devolver un objeto con elementos adicionales 
				que pueden ser útiles y no solo lo que pide a no ser que el mismo haga el filtro
				*/
				page: page,
				limit: limit,
				total: total,
				prev:
					page - 1 > 0
						? `/api/categories?page=${page - 1}&limit=${limit}`
						: null,
				next:
					page < totalPages
						? `/api/categories?page=${page + 1}&limit=${limit}`
						: null,

				data: categories.map((category) => CategoryEntity.fromObj(category)),
			};
		} catch (error) {
			if (error instanceof CustomError) throw error; // los tuyos pasan tal cual
			console.log({ error }); // esto iria a un logger
			throw CustomError.internalServer("Internal Server Error");
		}
	}
}
