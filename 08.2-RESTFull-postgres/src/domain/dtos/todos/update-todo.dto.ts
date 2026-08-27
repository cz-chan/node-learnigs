import { Temporal } from "temporal-polyfill";

export class UpdateTodoDTO {
	readonly id: number; // la única no modificable y obligatoria

	// ambas pueden ser opcionales porque pueden venir o no
	readonly text?: string;
	readonly completedAt?: Temporal.PlainDateTime | null;

	constructor(
		id: number,
		text: string,
		completedAt: Temporal.PlainDateTime | null,
	) {
		// como se firma se debe desestructurar
		this.id = id;
		this.text = text;
		this.completedAt = completedAt;
	}

	/*
  creamos un método que mande el objeto que queremos actualizar con las 
  properties únicas necesarias que te envia y no todas las uqe tiene ya 
  que si fueran 30/40... sería una saturación de la red innecesaria
  */
	get values() {
		const returnObj: { [key: string]: any } = {};
		// creamos un objeto vacio que le vamos añadiendo las porperties que son enviadas, solo esas

		if (this.text) returnObj.text = this.text;
		if (this.completedAt) returnObj.completedAt = this.completedAt;

		return returnObj;
	}

	static update(props: {
		[key: string]: any;
	}): [string, undefined] | [undefined, UpdateTodoDTO] {
		const { text, completedAt, id } = props;

		// el id es obligatorio, si no tienes o no es un número válido, no forma de actualizar nada
		if (!id || isNaN(Number(id)))
			return [`The id: ${id} must be a valid number`, undefined];

		/*
      varias posibilidaddes:
        - viene text y no completedAt
        - viene completedAt pero no text
        - vienen ambas
        - no viene ninguna
      
      casos:
        - tanto como si viene el texto y el completedAt, a la vez o por separado,
      necesito asignar esos nuevos valores a los que habían
        - si no vienen o uno de ellos o ninguno, necesito dejarlos como estaban

      si no vienen las properties, esse valor tiene que ser undefined pero no significa
      que cambie a ese valor, simplemente es que no vienen en el cuerpo del DTO
    */

		// variable para asignar la nueva fecha
		let newCompletedAt = completedAt;

		if (completedAt) {
			try {
				newCompletedAt = Temporal.PlainDateTime.from(completedAt);
			} catch {
				return [
					"completedAt property must be a valid date: YYYY-MM-DD",
					undefined,
				];
			}
		}

		return [undefined, new UpdateTodoDTO(id, text, newCompletedAt)];
	}
}
