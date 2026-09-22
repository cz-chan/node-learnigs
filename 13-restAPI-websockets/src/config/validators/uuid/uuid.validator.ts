import { validate as uuidValidate } from "uuid";

export class IsValidUUID {
	static isValid(id: string) {
		return uuidValidate(id);
	}
}
