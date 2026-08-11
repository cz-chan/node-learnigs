/**
 * este archivo sirve para mantener estructurado la lógica del servidor y
 * como se interactua con el
 */

import { CreateTable } from "../domain/useCases/create-table.useCase.ts";

interface RunOptions {
	baseTable: number;
	limitTable: number;
	showTable?: boolean;
}

export class ServerApp {
	static async run({ baseTable, limitTable, showTable }: RunOptions) {
		console.log("Server running...");

		const table = new CreateTable().execute({ baseTable, limitTable });

		if (showTable) console.log(table);
	}
}
