import { CustomError } from "../errors/custom.error.ts";

export class CategoryEntity {
	public readonly name: string;
	public readonly available: boolean;
	public readonly id: string;

	constructor(name: string, available: boolean, id: string) {
		this.name = name;
		this.available = available;
		this.id = id;
	}

	static fromObj(options: { [key: string]: any }) {
		const { name, available, id } = options;

		if (!name) {
			throw CustomError.badRequest("Missing email");
		}
		if (available === undefined) {
			throw CustomError.badRequest("Missing available");
		}
		if (!id) {
			throw CustomError.badRequest("Missing ID");
		}

		return new CategoryEntity(name, available, id);
	}
}
