import { CustomError } from "../errors/custom.error.ts";

export class CategoryEntity {
	public readonly name: string;
	public readonly isAvailable: boolean;
	public readonly id: string;

	constructor(name: string, isAvailable: boolean, id: string) {
		this.name = name;
		this.isAvailable = isAvailable;
		this.id = id;
	}

	static fromObj(options: { [key: string]: any }) {
		const { name, isAvailable, id } = options;

		if (!name) {
			throw CustomError.badRequest("Missing email");
		}
		if (isAvailable === undefined) {
			throw CustomError.badRequest("Missing isAvailable");
		}
		if (!id) {
			throw CustomError.badRequest("Missing ID");
		}

		return new CategoryEntity(name, isAvailable, id);
	}
}
