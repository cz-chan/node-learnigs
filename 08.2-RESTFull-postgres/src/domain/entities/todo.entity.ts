// ortogonalidad

import { Temporal } from "temporal-polyfill";

export class TodoEntity {
	// mismo motivo que en el controller: nada de "parameter properties" (public id: number),
	// Node ejecuta el .ts en strip-only mode (solo borra tipos, no genera this.id = id)
	public id: number;
	public text: string;
	public completedAt: Temporal.PlainDateTime | null | undefined;

	constructor(
		id: number,
		text: string,
		completedAt?: Temporal.PlainDateTime | null,
	) {
		this.id = id;
		this.text = text;
		this.completedAt = completedAt;
	}

	get isCompleted() {
		// doble negación para devolver true si tiene el completedAt
		return !!this.completedAt;
	}

	// esta clase es para pasarle al TodoEntity un Todo y lo transforme en un TodoEntity
	public static fromObject(object: { [key: string]: any }): TodoEntity {
		const { id, text, completedAt } = object;
		if (!id) throw "id is required";
		if (!text) throw "text is required";

		let newCompletedAt;
		if (completedAt) {
			try {
				newCompletedAt = Temporal.PlainDateTime.from(completedAt);
			} catch {
				throw "completedAt is not a valid date, must be YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss";
			}
		}

		return new TodoEntity(id, text, newCompletedAt);
	}
}
