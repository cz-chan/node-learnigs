// ortogonalidad

import type { Temporal } from "temporal-polyfill";

export class TodoEntity {
	constructor(
		public id: number,
		public text: string,
		public completedAt?: Temporal.PlainDateTime | null,
	) {}

	get isCompleted() {
		// doble negación para devolver true si tiene el completedAt
		return !!this.completedAt;
	}
}
