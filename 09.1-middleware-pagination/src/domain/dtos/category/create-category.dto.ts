export class CreateCategoryDTO {
	// como mínimo para crear una categoría necesitas el nombre de la categoria a crear
	// y si está disponible en el momento en el que la creas
	private readonly name: string;
	private readonly available: boolean;

	// al ser un constructor privado SOLO lo puedo llamar desde la pripia clase (no instancias)
	private constructor(name: string, available: boolean) {
		this.name = name;
		this.available = available;
	}

	static create(object: {
		[key: string]: any;
	}): [string | undefined, undefined | CreateCategoryDTO] {
		// necesitas " ?? {} " sino no cae en el error (!name) y da un 500
		const { name, available } = object ?? {};

		// ponemos esta variable para hacer la conversión de un string a un boolean
		let isAvailableBoolean = false;

		if (!name) return ["Missing name", undefined];

		/*
		comprobaciones pra que available sea un boolean y sino, salte el error
		el != (sería el simil al doble igual, no triple) cubre undefined Y null,
		ambos se quedan en false por defecto. Cualquier string que no sea true/false
		pasará al error. si mandas null o undefined como string, tb irá al error
		*/
		if (available != null) {
			if (typeof available === "boolean") {
				isAvailableBoolean = available; // haces el available de tipo isAvailableBoolean
			} else if (available === "true" || available === "false") {
				// si es true/false igualas los tipos ya que " === 'true' " es una comparación no asignación
				isAvailableBoolean = available === "true";
			} else {
				return ["The available must be a boolean: true or false", undefined];
			}
		}

		return [undefined, new CreateCategoryDTO(name, isAvailableBoolean)];
	}
}
