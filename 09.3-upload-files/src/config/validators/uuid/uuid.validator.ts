import { validate as uuidValidate } from "uuid";

export class IsValidUUID {
	static isValid(id: string) {
		return uuidValidate(id);
	}
}

/**
 * con la validación de UUID no es necesario crear un DTO específico
 * ya que simplemente es comprobar el nombre de la imagen que pide +
 * si está autorizado con el token
 */
