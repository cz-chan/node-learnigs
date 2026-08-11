// reglas para que el caso de uso funcione
export interface CreateTableUserCase {
	execute: (options: CreateTableOptions) => string;
}
export interface CreateTableOptions {
	baseTable: number;
	limitTable?: number; // si lo pongo opcional, necesito darle un valor por defecto en el método
}

export class CreateTable implements CreateTableUserCase {
	/**
	 * El constructuro en este caso de uso no sirve para nada pero es el método que nos permite
	 * inyectar dependencias (DI: Dependency Injection)
	 */
	constructor() {}

	execute({ baseTable, limitTable = 10 }: CreateTableOptions) {
		let outputMessage: string = "";
		for (let i = 0; i <= limitTable; i++) {
			outputMessage += `${i} X ${baseTable} = ${i * baseTable}\n`;
		}

		return outputMessage;
	}
}
