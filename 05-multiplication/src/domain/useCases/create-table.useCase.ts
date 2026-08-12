// reglas para que el caso de uso funcione
export interface CreateTableUserCase {
	execute: (options: CreateTableOptions) => string;
}
export interface CreateTableOptions {
	baseTable: number;
	limitTable?: number; // si lo pongo opcional, necesito darle un valor por defecto en el método
	/**
	 * el problema con el descriptionTable es que puede o no llegar y dependiendo de si llega o no,
	 * muestro un return u otro.
	 *
	 * El `| undefined` no es redundante aquí: con "exactOptionalPropertyTypes": true
	 * en el tsconfig, `?: string` solo permite OMITIR la propiedad, no pasarla con
	 * valor undefined. Como en server-app.ts siempre la paso (aunque venga vacía
	 * porque me hace falta leerla desde este archivo), necesito declarar
	 * explícitamente que undefined es un valor válido.
	 *
	 * pero no pasa con el limitTable pq aunque lo haga obligatorio y no le pase nada, como
	 * yargs.plugin le está pasando un valor de 10 por defecto, no revienta
	 */
	descriptionTable?: string | undefined;
}

export class CreateTable implements CreateTableUserCase {
	/**
	 * El constructuro en este caso de uso no sirve para nada pero es el método que nos permite
	 * inyectar dependencias (DI: Dependency Injection)
	 */
	constructor() {}

	execute({
		baseTable,
		limitTable = 10, // como lo hago opcional, le doy un valor por defecto aquí
		// aunque con yargs, este valor lo omitiría y siempre cogería el yargs como preferencia
		descriptionTable,
	}: CreateTableOptions) {
		let titleTable: string = `==================
TABLA DEL ${baseTable}
==================
		`;

		let outputMessage: string = "";
		for (let i = 0; i <= limitTable; i++) {
			outputMessage += `${i} X ${baseTable} = ${i * baseTable}`;

			if (i < limitTable) outputMessage += "\n";
		}

		return descriptionTable
			? `Description: ${descriptionTable}\n${titleTable}\n${outputMessage}
			`
			: `${titleTable}\n${outputMessage}`;
	}
}
