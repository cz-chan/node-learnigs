export class CreateCategoryDTO {
	// como mínimo para crear una categoría necesitas el nombre de la categoria a crear
	// y si está disponible en el momento en el que la creas
	// ambas son públicas porque quieres que otros componentes las lean, no solo esta clase
	// (como el category.services uqe le hace falta mirar qyé nombre hay para saber si ya
	// existe o no la clase y no duplicar)
	public readonly name: string;
	public readonly isAvailable: boolean;
	// las properties seben SER iguales, no puedo poner un available en el categoryDto
	// y un isAvailable en el productDto, todas las properties deben ser iguales, mismo nombre

	// al ser un constructor privado SOLO lo puedo llamar desde la pripia clase (no instancias)
	private constructor(name: string, isAvailable: boolean) {
		this.name = name;
		this.isAvailable = isAvailable;
	}

	static create(object: {
		[key: string]: any;
	}): [string | undefined, undefined | CreateCategoryDTO] {
		// necesitas " ?? {} " sino no cae en el error (!name) y da un 500
		const { name, isAvailable } = object ?? {};

		// ponemos esta variable para hacer la conversión de un string a un boolean
		let isAvailableBoolean = false;

		if (!name) return ["Missing name", undefined];

		/*
		comprobaciones pra que isAvailable sea un boolean y sino, salte el error
		el != (sería el simil al doble igual, no triple) cubre undefined Y null,
		ambos se quedan en false por defecto. Cualquier string que no sea true/false
		pasará al error. si mandas null o undefined como string, tb irá al error
		*/
		if (isAvailable != null) {
			if (typeof isAvailable === "boolean") {
				isAvailableBoolean = isAvailable; // haces el isAvailable de tipo isAvailableBoolean
			} else if (isAvailable === "true" || isAvailable === "false") {
				// si es true/false igualas los tipos ya que " === 'true' " es una comparación no asignación
				isAvailableBoolean = isAvailable === "true";
			} else {
				return ["The isAvailable must be a boolean: true or false", undefined];
			}
		}

		return [undefined, new CreateCategoryDTO(name, isAvailableBoolean)];
	}
}
