import { regex } from "../../../config/regex.ts";
import { IsMongoID } from "../../../config/validators/mongodb/mongo-id.validator.ts";

export class CreateProductDTO {
	public readonly name: string;
	public readonly isAvailable: boolean;
	public readonly price: number;
	public readonly description: string;
	/**
	 * ambas propeties son string que contiene el id del usuario y el id de la categoría
	 * y si no vienen no se peuden crear producto.
	 *
	 * estos ids pueden ser strings o pueden ser ids del topo de ID de Mongo _id.
	 *
	 * Hay en el regex.ts un mongoId para validar ambos ids. Aunque sean distintos, los
	 * dos son del tipo "_id" por lo que comparten estructura y validación
	 */
	public readonly user: string;
	public readonly category: string;

	// private porque SOLO el dto puede crear la clase
	private constructor(
		name: string,
		isAvailable: boolean,
		price: number,
		description: string,
		user: string,
		category: string,
	) {
		this.name = name;
		this.isAvailable = isAvailable;
		this.price = price;
		this.description = description;
		this.user = user;
		this.category = category;
	}

	static create(props: {
		[key: string]: any;
	}): [string | undefined, undefined | CreateProductDTO] {
		const { name, isAvailable, price, description, user, category } = props;

		// variables OBLIGATORIAS que tienes en el /data/mongodb/product.model.ts que has setteado tu
		if (!name) return ["Missing name", undefined];
		if (!description) return ["Missing description", undefined];
		if (!user) return ["Missing user", undefined];
		// if (!regex.mongoId.test(user)) return ["User id is not valid", undefined]; // forma "débil"
		if (!IsMongoID.isValid(user)) return ["Invalid User ID", undefined];
		if (!category) return ["Missing category", undefined];
		// if (!regex.mongoId.test(category))
		// 	return ["Category id is not valid", undefined];
		if (!IsMongoID.isValid(category)) return ["Invalid category id", undefined];

		// validación del boolean y no un string
		let isAvailableBoolean = false;

		if (isAvailable != null) {
			if (typeof isAvailable === "boolean") {
				isAvailableBoolean = isAvailable; // haces el available de tipo isAvailableBoolean
			} else if (isAvailable === "true" || isAvailable === "false") {
				// si es true/false igualas los tipos ya que " === 'true' " es una comparación no asignación
				isAvailableBoolean = isAvailable === "true";
			} else {
				return ["The available must be a boolean: true or false", undefined];
			}
		}

		return [
			undefined,
			new CreateProductDTO(
				name,
				isAvailable,
				price,
				description,
				user,
				category,
			),
		];
	}
}
